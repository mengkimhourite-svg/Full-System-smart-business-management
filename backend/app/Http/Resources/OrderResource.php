<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray($request): array
    {
        $statusMap = [
            'pending' => 'Pending',
            'processing' => 'Processing',
            'completed' => 'Completed',
            'cancelled' => 'Cancelled',
        ];
        $payMap = [
            'paid' => 'Paid',
            'partial' => 'Partial',
            'unpaid' => 'Pending',
        ];

        $payment = $this->payment_status
            ? ($payMap[$this->payment_status] ?? ucfirst($this->payment_status))
            : ($this->status === 'completed' ? 'Paid' : 'Pending');

        return [
            'id' => $this->id,
            'customer' => optional($this->customer)->name ?? 'Walk-in',
            'date' => optional($this->created_at)?->toDateString(),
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
            'subtotal' => (float) $this->subtotal,
            'discount' => (float) $this->discount,
            'tax' => (float) $this->tax,
            'total' => (float) $this->total,
            'payment' => $payment,
            'status' => $statusMap[$this->status] ?? ucfirst($this->status ?? 'Pending'),
        ];
    }
}
