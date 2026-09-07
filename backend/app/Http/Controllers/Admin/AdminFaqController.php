<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Faq;
use App\Models\FaqCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminFaqController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'faqs' => Faq::with('category')->orderBy('sort_order')->get(),
            'categories' => FaqCategory::orderBy('sort_order')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'question' => ['required', 'string', 'max:255'],
            'answer' => ['required', 'string'],
            'faq_category_id' => ['nullable', 'integer', 'exists:faq_categories,id'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        $faq = Faq::create($validated);

        return response()->json(['message' => 'FAQ created.', 'faq' => $faq], 201);
    }

    public function update(Request $request, Faq $faq): JsonResponse
    {
        $validated = $request->validate([
            'question' => ['sometimes', 'string', 'max:255'],
            'answer' => ['sometimes', 'string'],
            'faq_category_id' => ['nullable', 'integer', 'exists:faq_categories,id'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        $faq->update($validated);

        return response()->json(['message' => 'FAQ updated.', 'faq' => $faq->fresh()]);
    }

    public function destroy(Faq $faq): JsonResponse
    {
        $faq->delete();

        return response()->json(['message' => 'FAQ deleted.']);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        $category = FaqCategory::create($validated);

        return response()->json(['message' => 'Category created.', 'category' => $category], 201);
    }
}
