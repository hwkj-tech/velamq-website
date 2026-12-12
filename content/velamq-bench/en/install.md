# Download and install

Choose the VelaMQ Bench 0.4.0 package for your operating system and processor. Each archive includes the load engine and Web console.

## Download a package

The files below are from [GitHub Release v0.4.0](https://github.com/hwkj-tech/velamq-bench/releases/tag/v0.4.0). On Linux and macOS, run `uname -m` to check the processor architecture.

| Platform | Processor | Download |
| --- | --- | --- |
| Linux | x86_64 | [velamq-bench-v0.4.0-linux-x86_64-musl.tar.gz](https://github.com/hwkj-tech/velamq-bench/releases/download/v0.4.0/velamq-bench-v0.4.0-linux-x86_64-musl.tar.gz) |
| Linux | ARM64 | [velamq-bench-v0.4.0-linux-aarch64-musl.tar.gz](https://github.com/hwkj-tech/velamq-bench/releases/download/v0.4.0/velamq-bench-v0.4.0-linux-aarch64-musl.tar.gz) |
| macOS | Apple Silicon | [velamq-bench-v0.4.0-macos-aarch64.tar.gz](https://github.com/hwkj-tech/velamq-bench/releases/download/v0.4.0/velamq-bench-v0.4.0-macos-aarch64.tar.gz) |
| macOS | Intel | [velamq-bench-v0.4.0-macos-x86_64.tar.gz](https://github.com/hwkj-tech/velamq-bench/releases/download/v0.4.0/velamq-bench-v0.4.0-macos-x86_64.tar.gz) |
| Windows | x86_64 | [velamq-bench-v0.4.0-windows-x86_64.zip](https://github.com/hwkj-tech/velamq-bench/releases/download/v0.4.0/velamq-bench-v0.4.0-windows-x86_64.zip) |

Download [SHA256SUMS](https://github.com/hwkj-tech/velamq-bench/releases/download/v0.4.0/SHA256SUMS) and find the matching file name. Run `sha256sum` on Linux, `shasum -a 256` on macOS or `Get-FileHash -Algorithm SHA256` in Windows PowerShell, followed by your archive name. Compare the output with the published checksum before extracting.

## Files in the package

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
