<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('investpro:accrue-profits')->everyMinute();
Schedule::command('investpro:digest')->dailyAt('08:00');
Schedule::command('backup:db')->dailyAt('02:00');
