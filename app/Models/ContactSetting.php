<?php

namespace App\Models;

use Database\Factories\ContactSettingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Singleton contact details for the foundation office, shared across the
 * public portal. A missing row falls back to defaults().
 *
 * @property int $id
 * @property string $office
 * @property string $phone
 * @property string $ppdb_phone
 * @property string $email
 * @property string $hours
 * @property string $region
 * @property string $map_query
 * @property string|null $map_note
 * @property string $ppdb_url
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'office',
    'phone',
    'ppdb_phone',
    'email',
    'hours',
    'region',
    'map_query',
    'map_note',
    'ppdb_url',
])]
class ContactSetting extends Model
{
    /** @use HasFactory<ContactSettingFactory> */
    use HasFactory;

    protected $table = 'contact_settings';

    /**
     * The saved settings, or an unsaved instance holding the defaults.
     */
    public static function current(): self
    {
        return static::query()->oldest('id')->first() ?? new static(static::defaults());
    }

    /**
     * @return array{office: string, phone: string, ppdb_phone: string, email: string, hours: string, region: string, map_query: string, map_note: string|null, ppdb_url: string}
     */
    public static function defaults(): array
    {
        return [
            'office' => 'Jl. Ks. Tubun No. 77, Rejasari, Purwokerto Barat, Banyumas, Jawa Tengah',
            'phone' => '(0281) 433 237',
            'ppdb_phone' => '0877-1870-7000',
            'email' => 'lpaputraharapanpurwokerto@gmail.com',
            'hours' => 'Senin–Jumat, 07.00–15.00 WIB',
            'region' => 'Purwokerto Barat, Banyumas, Jawa Tengah',
            'map_query' => 'Jl. Ks. Tubun No.77, Rejasari, Purwokerto Barat, Banyumas, Jawa Tengah',
            'map_note' => 'Peta mengarah ke kantor yayasan di Jl. Ks. Tubun, Purwokerto Barat.',
            'ppdb_url' => 'https://ppdb.putraharapan.my.id/',
        ];
    }

    /**
     * @return array{office: string, phone: string, ppdb_phone: string, email: string, hours: string, region: string, map_query: string, map_note: string|null, ppdb_url: string}
     */
    public function toContent(): array
    {
        return [
            'office' => $this->office,
            'phone' => $this->phone,
            'ppdb_phone' => $this->ppdb_phone,
            'email' => $this->email,
            'hours' => $this->hours,
            'region' => $this->region,
            'map_query' => $this->map_query,
            'map_note' => $this->map_note,
            'ppdb_url' => $this->ppdb_url,
        ];
    }
}
