<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return ['name' => config('app.name'), 'version' => '1.0.0'];
});

Route::get('/docs', function () {
    $config = config('l5-swagger.documentations.default');
    return view('l5-swagger::index', [
        'documentation' => 'default',
        'documentationTitle' => $config['api']['title'] ?? 'Default',
        'secure' => request()->secure(),
        'urlToDocs' => url('docs/json'),
        'urlsToDocs' => [$config['api']['title'] ?? 'InvestPro API' => url('docs/json')],
        'operationsSorter' => config('l5-swagger.defaults.operations_sort'),
        'configUrl' => config('l5-swagger.defaults.additional_config_url'),
        'validatorUrl' => config('l5-swagger.defaults.validator_url'),
        'useAbsolutePath' => $config['paths']['use_absolute_path'] ?? true,
    ]);
});

Route::get('/docs/json', function () {
    $path = storage_path('api-docs/api-docs.json');
    if (! file_exists($path)) {
        abort(404, 'Documentation file not found. Run `php artisan l5-swagger:generate`.');
    }
    return response(file_get_contents($path), 200, ['Content-Type' => 'application/json']);
});
