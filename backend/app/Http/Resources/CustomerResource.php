<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    public function toArray($request): array
    {
        $orders = $this->whenLoaded('orders') ? $this->orders->count() : null;
        $spent = $this->whenLoaded('sales') ? (float) $this->sales->sum('total') : null;
        $last = $this->whenLoaded('sales') && $this->sales->isNotEmpty()
            ? optional($this->sales->max('created_at'))?->toDateString()
            : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'orders' => $orders === null ? null : (int) $orders,
            'spent' => $spent === null ? null : (float) $spent,
            'last' => $last,
            'status' => $this->is_active ? 'Active' : 'Inactive',
            'is_active' => (bool) $this->is_active,
        ];
    }
}
