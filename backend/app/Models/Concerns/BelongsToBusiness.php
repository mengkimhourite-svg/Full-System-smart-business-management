<?php

namespace App\Models\Concerns;

use App\Models\Branch;
use App\Models\Business;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

trait BelongsToBusiness
{
    /**
     * Boot the trait: register a global scope that filters rows by the
     * authenticated user's business (and optionally branch), and a creating
     * hook that stamps every new record with the acting user's tenancy.
     */
    public static function bootBelongsToBusiness(): void
    {
        static::addGlobalScope('business', new class implements Scope
        {
            public function apply(Builder $builder, \Illuminate\Database\Eloquent\Model $model): void
            {
                $user = auth()->user();

                if ($user && $user->business_id) {
                    // Qualify with the model's table so joined queries (e.g.
                    // sale_items joined to sales) don't produce an ambiguous
                    // column reference on databases like MySQL.
                    $table = $model->getTable();
                    $builder->where($table.'.business_id', $user->business_id);

                    if ($user->branch_id) {
                        $builder->where($table.'.branch_id', $user->branch_id);
                    }
                }
            }
        });

        static::creating(function (Model $model) {
            $user = auth()->user();

            // Only stamp when an authenticated, business-scoped user exists.
            // Super Admins (no business_id) are global and may assign freely.
            if ($user && $user->business_id) {
                $model->business_id = $user->business_id;
                $model->branch_id = $user->branch_id;
            }
        });
    }

    public function business(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function branch(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }
}
