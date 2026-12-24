<?php

namespace App\Console\Commands;

use App\ContentType;
use App\Jobs\SyncContentVectorJob;
use App\Jobs\SyncSiteKnowledgeJob;
use App\Models\Concerns\IndexableContent;
use App\Models\ContentVector;
use App\Services\Rag\EmbeddingService;
use App\Services\Rag\QdrantVectorService;
use App\Services\Rag\TextChunkerService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

#[Signature('rag:reindex
    {--purge : Hapus seluruh koleksi Qdrant dan content_vectors sebelum mengindeks ulang (membersihkan orphan)}
    {--sync : Jalankan sinkron (tanpa queue) agar langsung selesai dan terukur}')]
#[Description('Indeks ulang seluruh konten ke Qdrant dan content_vectors')]
class RagReindex extends Command
{
    public function handle(QdrantVectorService $qdrant): int
    {
        $contents = $this->allContents();

        $this->info("Konten ditemukan: {$contents->count()}");

        if ($this->option('purge')) {
            $this->warn('Menghapus koleksi Qdrant dan tabel content_vectors…');
            $qdrant->deleteCollection();
            $qdrant->ensureCollectionExists((int) config('rag.qdrant.dimension'));
            ContentVector::query()->delete();
        }

        $sync = (bool) $this->option('sync');
        $bar = $this->output->createProgressBar($contents->count());
        $failed = 0;

        foreach ($contents as $content) {
            try {
                $job = new SyncContentVectorJob($content->getMorphClass(), $content->getKey());

                if ($sync) {
                    retry(3, fn () => $job->handle(
                        app(TextChunkerService::class),
                        app(EmbeddingService::class),
                        $qdrant,
                    ), 2000);
                } else {
                    SyncContentVectorJob::dispatch($content->getMorphClass(), $content->getKey());
                }
            } catch (\Throwable $e) {
                $failed++;
                $this->newLine();
                $this->error("Gagal mengindeks {$content->getMorphClass()}:{$content->getKey()} — {$e->getMessage()}");
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        try {
            $sync
                ? retry(3, fn () => SyncSiteKnowledgeJob::dispatchSync(), 2000)
                : SyncSiteKnowledgeJob::dispatch();
        } catch (\Throwable $e) {
            $failed++;
            $this->error("Gagal mengindeks kontak, unit, dan profil yayasan: {$e->getMessage()}");
        }

        if ($failed > 0) {
            $this->error("Selesai dengan {$failed} kegagalan.");

            return self::FAILURE;
        }

        $this->info($sync ? 'Selesai: seluruh konten terindeks.' : 'Selesai: seluruh job indeks telah diantrekan.');

        return self::SUCCESS;
    }

    /**
     * @return Collection<int, IndexableContent&Model>
     */
    private function allContents(): Collection
    {
        /** @var Collection<int, IndexableContent&Model> $contents */
        $contents = collect();

        foreach (ContentType::cases() as $type) {
            $class = $type->model();
            $contents = $contents->merge($class::query()->get());
        }

        return $contents;
    }
}
