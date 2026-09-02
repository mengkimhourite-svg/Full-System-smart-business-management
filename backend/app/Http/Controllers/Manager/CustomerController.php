<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\OrderResource;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    protected function normalizePhone(?string $phone): ?string
    {
        if (empty($phone)) return null;
        $digits = preg_replace('/\D/', '', $phone);
        if (str_starts_with($digits, '0')) $digits = substr($digits, 1);
        if (str_starts_with($digits, '855')) $digits = substr($digits, 3);
        if (strlen($digits) < 8 || strlen($digits) > 9) return $phone;
        return '+855' . $digits;
    }
    public function index(Request $request)
    {
        $query = Customer::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('email', 'like', '%' . $search . '%')
                  ->orWhere('phone', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        if ($request->filled('status')) {
            $query->where('is_active', $request->status !== 'Inactive');
        }

        $sortBy = in_array($request->sort_by, ['name', 'created_at', 'email', 'credit_limit'])
            ? $request->sort_by
            : 'name';
        $sortDir = $request->sort_dir === 'desc' ? 'desc' : 'asc';

        $perPage = $request->integer('per_page', 15);

        $customers = $query->orderBy($sortBy, $sortDir)->paginate($perPage);

        // Batch-load aggregates in one query instead of 3 separate sub-queries per customer
        $customerIds = $customers->pluck('id')->toArray();
        $aggregates = DB::select('
            SELECT
                customer_id,
                COUNT(DISTINCT orders.id) as orders_count,
                COALESCE(SUM(sales.total), 0) as sales_total_sum,
                MAX(sales.created_at) as sales_latest
            FROM customers
            LEFT JOIN orders ON orders.customer_id = customers.id
            LEFT JOIN sales ON sales.customer_id = customers.id AND sales.status = :completed
            WHERE customers.id IN (' . implode(',', array_fill(0, count($customerIds), '?')) . ')
            GROUP BY customer_id
        ', array_merge(['completed'], $customerIds));

        $aggMap = collect($aggregates)->mapWithKeys(fn ($row) => [
            $row->customer_id => [
                'orders_count' => (int) $row->orders_count,
                'sales_total_sum' => (float) $row->sales_total_sum,
                'sales_latest' => $row->sales_latest,
            ],
        ])->toArray();

        $customers->getCollection()->transform(function ($customer) use ($aggMap) {
            $agg = $aggMap[$customer->id] ?? ['orders_count' => 0, 'sales_total_sum' => 0, 'sales_latest' => null];
            $customer->setRelation('orders', collect());
            $customer->orders_count = $agg['orders_count'];
            $customer->sales_total_sum = $agg['sales_total_sum'];
            $customer->sales_latest = $agg['sales_latest'];
            return $customer;
        });

        return CustomerResource::collection($customers);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'credit_limit' => 'nullable|numeric|min:0',
            'status' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        if (isset($data['status'])) {
            $data['is_active'] = $data['status'] !== 'Inactive';
        }

        $data['phone'] = $this->normalizePhone($data['phone'] ?? null);

        $customer = Customer::create($data);

        return (new CustomerResource(
            $customer->loadCount('orders')->loadSum('sales', 'total')->loadMax('sales', 'created_at')
        ))->response()->setStatusCode(201);
    }

    public function show(Customer $customer)
    {
        return new CustomerResource(
            $customer->loadCount('orders')->loadSum('sales', 'total')->loadMax('sales', 'created_at')
        );
    }

    public function update(Request $request, Customer $customer)
    {
        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'credit_limit' => 'nullable|numeric|min:0',
            'status' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        if (isset($data['status'])) {
            $data['is_active'] = $data['status'] !== 'Inactive';
        }

        if (array_key_exists('phone', $data)) {
            $data['phone'] = $this->normalizePhone($data['phone']);
        }

        $customer->update($data);

        return new CustomerResource(
            $customer->loadCount('orders')->loadSum('sales', 'total')->loadMax('sales', 'created_at')
        );
    }

    public function destroy(Customer $customer)
    {
        $customer->delete();

        return response()->json([
            'success' => true,
            'message' => 'Customer deleted',
            'data' => ['id' => $customer->id],
        ]);
    }

    public function orders(Customer $customer)
    {
        return OrderResource::collection(
            $customer->orders()->with(['customer', 'user', 'items.product'])->paginate(10)
        );
    }
}
