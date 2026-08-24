<?php

use App\Http\Controllers\ApiDocsController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect('/api/docs');
});

/*
|--------------------------------------------------------------------------
| API Documentation / Explorer
|--------------------------------------------------------------------------
| A self-contained, dark-themed explorer that reads every registered API
| route from the router (the single source of truth) and renders it. It
| never hardcodes the endpoint list, so new routes appear automatically.
*/
Route::get('/api/docs', [ApiDocsController::class, 'index']);
