<?php

namespace App\Http\Controllers;

use App\Models\Faq;
use Illuminate\Http\JsonResponse;

class FaqController extends Controller
{
    public function index(): JsonResponse
    {
        $faqs = Faq::with('category')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get()
            ->groupBy(fn ($faq) => $faq->category?->name ?? 'General');

        return response()->json(['faqs' => $faqs]);
    }
}
