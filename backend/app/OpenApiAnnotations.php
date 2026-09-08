<?php

namespace App;

use OpenApi\Attributes as OA;

#[OA\OpenApi(
    info: new OA\Info(
        title: 'InvestPro API',
        version: '1.0.0',
        contact: new OA\Contact(email: 'support@investpro.com')
    ),
    paths: [
        new OA\PathItem(
            path: '/v1/plans',
            get: new OA\Get(
                summary: 'List all active investment plans',
                tags: ['Plans'],
                responses: [
                    new OA\Response(response: 200, description: 'List of plans'),
                ]
            )
        ),
    ]
)]
class OpenApiAnnotations
{
}
