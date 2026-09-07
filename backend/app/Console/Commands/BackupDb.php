<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class BackupDb extends Command
{
    protected $signature = 'backup:db {--stream}';

    protected $description = 'Generate a backup of the application database';

    public function handle(): int
    {
        $filename = 'backup-'.now()->format('Y-m-d_H-i-s').'.sql';

        $exitCode = 0;

        try {
            $path = config('database.connections.mysql.database') ?? 'investpro';
            $host = config('database.connections.mysql.host') ?? '127.0.0.1';
            $username = config('database.connections.mysql.username') ?? 'root';
            $password = config('database.connections.mysql.password') ?? '';
            $port = config('database.connections.mysql.port') ?? '3306';

            $cmd = sprintf(
                'mysqldump -u%s%s -h%s -P%s %s 2>&1',
                $username,
                $password !== '' ? ' -p'.escapeshellarg($password) : '',
                $host,
                $port,
                $path
            );

            $output = [];
            exec($cmd, $output, $exitCode);

            if ($exitCode === 0) {
                Storage::disk('local')->put('backups/'.$filename, implode("\n", $output));
                $this->info('Database backup saved to storage/app/backups/'.$filename);
            } else {
                $this->error('mysqldump failed with exit code '.$exitCode);
            }
        } catch (\Throwable $e) {
            $this->error('Backup failed: '.$e->getMessage());
            $exitCode = 1;
        }

        return $exitCode;
    }
}