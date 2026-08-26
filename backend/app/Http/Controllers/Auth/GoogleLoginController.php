<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleLoginController extends Controller
{
    public function handle(Request $request)
    {
        $request->validate([
            'token' => 'required|string',
        ]);

        try {
            $googleUser = Socialite::driver('google')->stateless()->userFromToken($request->token);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid Google token or authentication failed.',
            ], 401);
        }

        if (! $googleUser || ! $googleUser->getEmail()) {
            return response()->json([
                'success' => false,
                'message' => 'Missing required Google information.',
            ], 422);
        }

        $user = User::where('google_id', $googleUser->getId())
            ->orWhere('email', $googleUser->getEmail())
            ->first();

        // Link an existing email account to its Google identity.
        if ($user && empty($user->google_id)) {
            $user->update([
                'google_id' => $googleUser->getId(),
                'avatar' => $googleUser->getAvatar(),
            ]);
        }

        if (! $user) {
            if (User::where('email', $googleUser->getEmail())->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Email already registered. Please login with your password.',
                ], 409);
            }

            $defaultRole = Cache::remember('roles:default:staff', now()->addMinutes(60), fn () => Role::where('slug', 'staff')->first());

            $user = User::create([
                'name' => $googleUser->getName() ?? 'Google User',
                'email' => $googleUser->getEmail(),
                'google_id' => $googleUser->getId(),
                'avatar' => $googleUser->getAvatar(),
                'password' => Hash::make(Str::random(32)),
                'role_id' => $defaultRole ? $defaultRole->id : null,
                'email_verified_at' => now(),
            ]);
        }

        $token = $user->createToken('google_auth')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Google login successful',
            'data' => [
                'user' => $user->load('role'),
                'token' => $token,
            ],
        ]);
    }
}
