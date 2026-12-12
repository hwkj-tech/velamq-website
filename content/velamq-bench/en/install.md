# Installation and startup

Start the local service from a multi-protocol preview package that includes the Web console. By default, Bench listens on port 8088 on 127.0.0.1 and stores scenarios, profiles and runs in a local SQLite database.

## Check the build and files

[GitHub Releases](https://github.com/hwkj-tech/velamq-bench/releases) lists publicly available packages. The multi-protocol preview has yet to ship as a stable release. If you have a preview package, choose the build for your operating system and CPU, extract it and open the directory containing these files.

| File or directory | Purpose |
| --- | --- |
| `velamq-bench` or `velamq-bench.exe` | Runs the console, API and load engine |
| `web/dist/index.html` and `web/dist/assets/` | Web files. Keep this directory structure intact. |
| `velamq-connbench` | Optional standalone CLI for connection testing |

## Linux and macOS

Open a terminal in the extracted directory. Choose a writable directory for data.

```bash
export VELAMQ_BIND=127.0.0.1:8088
export VELAMQ_DATA_DIR="$PWD/data"
./velamq-bench
```

## Windows PowerShell

Open PowerShell in the extracted directory.

```powershell
$env:VELAMQ_BIND = '127.0.0.1:8088'
$env:VELAMQ_DATA_DIR = "$PWD\data"
.\velamq-bench.exe
```

## Check the service

Leave the terminal open and visit `http://127.0.0.1:8088/api/v2/health`. When you see `{"status":"ok"}`, open `http://127.0.0.1:8088` and follow the [quickstart](overview.md). To shut down, stop any active test and press Ctrl+C in the terminal.

| Variable | Default | When to change it |
| --- | --- | --- |
| `VELAMQ_BIND` | `127.0.0.1:8088` | If the port is in use, choose another local port and update the console and API URLs. |
| `VELAMQ_DATA_DIR` | `data` beside the executable | Use a persistent path to retain history between builds. |
| `VELAMQ_WEB_ROOT` | Looks for `web` beside the executable first | Point to the directory containing `dist/index.html`, typically `web`. |

## Backups and access

Use a separate data directory for your first trial. For migrations, stop the original service, back up its entire data directory, and start the new build against a copy. Verify scenarios and history. You can also move selected runs using [bundle export and import](reports.md).

Keep the default local binding. For remote team access, place an authenticated HTTPS reverse proxy in front of the service. Request headers, query strings, bodies and broker credentials can appear in the database and exported bundles. Use test accounts and restrict access to these files.
