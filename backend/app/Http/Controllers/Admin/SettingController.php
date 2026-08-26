<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Setting\SettingRequest;
use App\Http\Requests\Setting\UpdateSettingRequest;
use App\Http\Resources\SettingResource;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class SettingController extends Controller
{
    public function index(Request $request)
    {
        $query = Setting::query();

        if ($request->filled('group')) {
            $query->where('group', $request->group);
        }

        if ($request->filled('search')) {
            $query->where('key', 'like', '%' . $request->search . '%');
        }

        $perPage = min($request->integer('per_page', 50), 100);

        $paginator = $query->orderBy('key')->paginate($perPage);
        $paginator->getCollection()->transform(fn ($setting) => new SettingResource($setting));

        return response()->json([
            'success' => true,
            'message' => 'Settings retrieved',
            'data' => $paginator,
        ]);
    }

    public function store(SettingRequest $request)
    {
        if (Setting::where('key', $request->key)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => ['key' => ['The key already exists.']],
            ], 422);
        }

        $setting = Setting::create($request->validated());
        Cache::forget('settings:all');

        return response()->json([
            'success' => true,
            'message' => 'Setting created',
            'data' => new SettingResource($setting),
        ], 201);
    }

    public function show($key)
    {
        $setting = Cache::remember("settings:{$key}", now()->addMinutes(15), function () use ($key) {
            return Setting::where('key', $key)->first();
        });

        if (! $setting) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Setting retrieved',
            'data' => new SettingResource($setting),
        ]);
    }

    public function update(UpdateSettingRequest $request, $key)
    {
        $setting = Setting::where('key', $key)->first();

        if (! $setting) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $setting->update($request->validated());
        Cache::forget("settings:{$key}");
        Cache::forget('settings:all');

        return response()->json([
            'success' => true,
            'message' => 'Setting updated',
            'data' => new SettingResource($setting),
        ]);
    }

    public function destroy($key)
    {
        $setting = Setting::where('key', $key)->first();

        if (! $setting) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $setting->delete();
        Cache::forget("settings:{$key}");
        Cache::forget('settings:all');

        return response()->json([
            'success' => true,
            'message' => 'Setting deleted',
            'data' => ['key' => $key],
        ]);
    }
}
