<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Search Engine Indexing
    |--------------------------------------------------------------------------
    |
    | Turn this off on a staging site, so search engines never list a copy of
    | the portal next to the real one.
    |
    */

    'indexing' => (bool) env('SEO_INDEXING', true),

    /*
    |--------------------------------------------------------------------------
    | Default Share Image
    |--------------------------------------------------------------------------
    |
    | Shown in link previews (WhatsApp, Facebook, X) of pages that have no
    | photo of their own. 1200 x 630 pixels.
    |
    */

    'share_image' => '/img/bagikan.jpg',

];
