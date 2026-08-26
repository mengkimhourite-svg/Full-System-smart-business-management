<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Maps a Laravel Product model to the shape the frontend data layer expects
 * (see frontend src/services/productApi.js contract).
 */
class ProductResource extends JsonResource
{
    public function toArray($request): array
    {
        $stock = optional($this->inventory)->quantity ?? 0;
        $min = (int) ($this->reorder_level ?? 0);
        $status = !$this->is_active
            ? 'Inactive'
            : ($stock === 0 ? 'Out of Stock' : ($stock <= $min ? 'Low Stock' : 'In Stock'));

        return [
            'id' => $this->id,
            'name' => $this->name,
            'image_url' => $this->image_url,
            'sku' => $this->sku,
            'description' => $this->description,
            'category' => optional($this->category)->name,
            'price' => (float) $this->unit_price,
            'cost' => (float) $this->cost_price,
            'stock' => (int) $stock,
            'min' => $min,
            'unit' => $this->unit,
            'status' => $status,
            'is_active' => (bool) $this->is_active,
        ];
    }
}
