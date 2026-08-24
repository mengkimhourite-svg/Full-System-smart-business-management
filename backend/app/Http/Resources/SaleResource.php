<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class SaleResource extends JsonResource
{
    public function toArray($request): array
    {
        $statusMap = [
            'completed' => 'Completed',
            'refunded' => 'Refunded',
            'cancelled' => 'Cancelled',
            'pending' => 'Pending',
        ];
        $payMap = [
            'paid' => 'Paid',
            'partial' => 'Partial',
            'unpaid' => 'Pending',
        ];

        return [
            'id' => $this->id,
            'invoice' => $this->sale_number,
            'customer' => optional($this->customer)->name ?? 'Walk-in',
            'date' => optional($this->created_at)?->toDateString(),
            'items' => $this->whenLoaded('items', function () {
                return $this->items->map(function ($item) {
                    return [
                        'id' => $item->id,
                        'product' => optional($item->product)->name,
                        'quantity' => (int) $item->quantity,
                        'unit_price' => (float) $item->unit_price,
                        'total' => (float) $item->total,
                    ];
                });
            }),
            'subtotal' => (float) $this->subtotal,
            'discount' => (float) $this->discount,
            'tax' => (float) $this->tax,
            'total' => (float) $this->total,
            'payment' => $payMap[$this->payment_status] ?? ucfirst($this->payment_status ?? 'Pending'),
            'status' => $statusMap[$this->status] ?? ucfirst($this->status ?? 'Pending'),
        ];
    }
}
