<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Http\Requests\Expense\StoreExpenseRequest;
use App\Http\Requests\Expense\UpdateExpenseRequest;
use App\Http\Resources\ExpenseResource;
use App\Models\Expense;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $query = Expense::with('user');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('category', 'like', '%' . $search . '%')
                  ->orWhere('description', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }

        if ($request->filled('from')) {
            $query->whereDate('expense_date', '>=', $request->from);
        }

        if ($request->filled('to')) {
            $query->whereDate('expense_date', '<=', $request->to);
        }

        $perPage = $request->integer('per_page', 15);

        $paginator = $query->orderByDesc('expense_date')->paginate($perPage);
        $paginator->getCollection()->transform(fn ($expense) => new ExpenseResource($expense));

        return response()->json([
            'success' => true,
            'message' => 'Expenses retrieved',
            'data' => $paginator,
        ]);
    }

    public function store(StoreExpenseRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;

        $expense = Expense::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Expense created',
            'data' => new ExpenseResource($expense->load('user')),
        ], 201);
    }

    public function show($id)
    {
        $expense = Expense::with('user')->find($id);

        if (! $expense) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Expense retrieved',
            'data' => new ExpenseResource($expense),
        ]);
    }

    public function update(UpdateExpenseRequest $request, $id)
    {
        $expense = Expense::find($id);

        if (! $expense) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $expense->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Expense updated',
            'data' => new ExpenseResource($expense->load('user')),
        ]);
    }

    public function destroy($id)
    {
        $expense = Expense::find($id);

        if (! $expense) {
            return response()->json(['success' => false, 'message' => 'Resource not found'], 404);
        }

        $expense->delete();

        return response()->json([
            'success' => true,
            'message' => 'Expense deleted',
            'data' => ['id' => $id],
        ]);
    }
}
