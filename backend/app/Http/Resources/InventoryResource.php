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

        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'product' => optional($this->product)->name,
            'sku' => optional($this->product)->sku,
            'category' => optional(optional($this->product)->category)->name,
            'current' => $current,
            'min' => $min,
            'status' => $status,
            'updated' => optional($this->updated_at)?->toDateString(),
        ];
    }
}
