<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Services\SeoService;
use App\Services\SiteSearch;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    public function __invoke(Request $request, SiteSearch $search, SeoService $seo): Response
    {
        $input = $request->query('q');
        $query = is_string($input) ? Str::limit(Str::squish($input), 80, '') : '';

        // A single letter would match nearly every page.
        $isSearchable = mb_strlen($query) >= 2;

        return Inertia::render('public/search', [
            'head' => $seo->hidden($query !== '' ? "Cari: {$query}" : 'Cari'),
            'query' => $query,
            'groups' => $isSearchable ? $search->search($query) : [],
            'isSearchable' => $isSearchable,
        ]);
    }
}
