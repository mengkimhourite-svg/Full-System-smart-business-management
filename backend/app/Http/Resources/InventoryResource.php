<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class InventoryResource extends JsonResource
{
    public function toArray($request): array
    {
        $current = (int) $this->quantity;
        $min = (int) $this->reorder_level;

        $status = $current === 0
            ? 'Out of Stock'
            : ($current <= $min ? 'Low Stock' : 'In Stock');

        $updatedAt = optional($this->updated_at)?->toDateString()
            ?? optional($this->created_at)?->toDateString()
            ?? $this->last_counted_at?->toDateString();

        return [
            'id'         => 'INV-' . str_pad($this->id, 3, '0', STR_PAD_LEFT),
            'product_id' => $this->product_id,
            'product'    => optional($this->product)->name ?? '—',
            'image_url'  => optional($this->product)->image_url ?? '',
            'sku'        => optional($this->product)->sku ?? '—',
            'category'   => optional(optional($this->product)->category)->name ?? '—',
            'current'    => $current,
            'min'        => $min,
            'status'     => $status,
            'updated'    => $updatedAt,
        ];
    }
}
