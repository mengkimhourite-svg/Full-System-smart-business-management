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
        $methodMap = [
            'cash' => 'Cash',
            'card' => 'Card',
            'credit' => 'Credit',
            'bank_transfer' => 'Bank Transfer',
            'mobile_payment' => 'Mobile Payment',
        ];

        return [
            'id' => $this->id,
            'invoice' => $this->sale_number,
            'customer' => optional($this->customer)->name ?? 'Walk-in',
            'customer_id' => $this->customer_id,
            'customer_email' => optional($this->customer)->email,
            'user_name' => optional($this->user)->name,
            'items' => $this->whenLoaded('items', function () {
                return $this->items->map(function ($item) {
                    return [
                        'id' => $item->id,
                        'product' => optional($item->product)->name,
                        'image_url' => optional($item->product)->image_url,
                        'quantity' => (int) $item->quantity,
                        'unit_price' => (float) $item->unit_price,
                        'total' => (float) $item->total,
                    ];
                });
            }),
            'items_count' => $this->whenLoaded('items', fn () => $this->items->count()),
            'subtotal' => (float) $this->subtotal,
            'discount' => (float) $this->discount,
            'tax' => (float) $this->tax,
            'total' => (float) $this->total,
            'payment' => $payMap[$this->payment_status] ?? ucfirst($this->payment_status ?? 'Pending'),
            'payment_method' => $methodMap[$this->payment_method] ?? ucfirst($this->payment_method ?? 'Cash'),
            'status' => $statusMap[$this->status] ?? ucfirst($this->status ?? 'Pending'),
            'date' => optional($this->created_at)?->toDateString(),
            'datetime' => optional($this->created_at)?->toIso8601String(),
            'created_at' => optional($this->created_at)?->toIso8601String(),
            'updated_at' => optional($this->updated_at)?->toIso8601String(),
        ];
    }
}
