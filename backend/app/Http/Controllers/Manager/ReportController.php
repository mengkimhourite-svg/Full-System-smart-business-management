<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    protected ReportService $service;

    public function __construct(ReportService $service)
    {
        $this->service = $service;
    }

    public function dashboard()
    {
        return $this->ok('Dashboard retrieved', $this->service->dashboard());
    }

    public function sales(Request $request)
    {
        if ($error = $this->validateDates($request)) {
            return $error;
        }

        return $this->ok('Sales report retrieved', $this->service->sales($request->input('from'), $request->input('to')));
    }

    public function purchases(Request $request)
    {
        if ($error = $this->validateDates($request)) {
            return $error;
        }

        return $this->ok('Purchases report retrieved', $this->service->purchases($request->input('from'), $request->input('to')));
    }

    public function inventory()
    {
        return $this->ok('Inventory report retrieved', $this->service->inventory());
    }

    public function expenses(Request $request)
    {
        if ($error = $this->validateDates($request)) {
            return $error;
        }

        return $this->ok('Expenses report retrieved', $this->service->expenses($request->input('from'), $request->input('to')));
    }

    public function profitLoss(Request $request)
    {
        if ($error = $this->validateDates($request)) {
            return $error;
        }

        return $this->ok('Profit & loss retrieved', $this->service->profitLoss($request->input('from'), $request->input('to')));
    }

    protected function ok(string $message, $data)
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
        ]);
    }

    protected function validateDates(Request $request)
    {
        $from = $request->input('from');
        $to = $request->input('to');

        if (($from && ! $this->isValidDate($from)) || ($to && ! $this->isValidDate($to))) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid date format. Use YYYY-MM-DD.',
            ], 422);
        }

        return null;
    }

    protected function isValidDate($value): bool
    {
        $date = \DateTime::createFromFormat('Y-m-d', $value);

        return $date !== false && $date->format('Y-m-d') === $value;
    }
}
