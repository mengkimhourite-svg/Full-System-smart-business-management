<?php

namespace App\Http\Requests\Setting;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'key' => 'sometimes|required|string|max:255',
            'value' => 'nullable',
            'group' => 'nullable|string|max:255',
            'description' => 'nullable|string',
        ];
    }
}
