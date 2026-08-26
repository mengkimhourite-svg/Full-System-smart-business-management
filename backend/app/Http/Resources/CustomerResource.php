<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    public function toArray($request): array
    {
        $orders = $this->whenCounted('orders');
        $spent = $this->whenAggregated('sales', 'total', 'sum');
        $last = $this->sales_max_created_at ?? null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'orders' => $orders !== null ? (int) $orders : null,
            'spent' => is_numeric($spent) ? (float) $spent : null,
            'last' => $last?->toDateString() ?? null,
            'status' => $this->is_active ? 'Active' : 'Inactive',
            'is_active' => (bool) $this->is_active,
        ];
    }
}
