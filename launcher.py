#!/usr/bin/env python3
"""
VetDiagno - Unified Application Launcher
Starts backend, frontend, and opens browser automatically
"""

import os
import sys
import subprocess
import time
import webbrowser
from pathlib import Path

# Enable ANSI colors on Windows 10+
if sys.platform == 'win32':
    try:
        import ctypes
        kernel32 = ctypes.windll.kernel32
        kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)
    except Exception:
        pass

class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    END = '\033[0m'
    BOLD = '\033[1m'

def log(message, color=Colors.BLUE):
    print(f"{color}{message}{Colors.END}")

def get_python():
    root = Path(__file__).parent
    venv_python = root / '.venv' / 'Scripts' / 'python.exe'
    if venv_python.exists():
        return str(venv_python)
    return sys.executable

def get_pip():
    root = Path(__file__).parent
    venv_pip = root / '.venv' / 'Scripts' / 'pip.exe'
    if venv_pip.exists():
        return str(venv_pip)
    return 'pip'

def setup_environment():
    env = os.environ.copy()
    if sys.platform == 'win32':
        nodejs_paths = [
            r'C:\Program Files\nodejs',
            r'C:\Program Files (x86)\nodejs',
        ]
        for p in nodejs_paths:
            if os.path.exists(p) and p not in env.get('PATH', ''):
                env['PATH'] = p + ';' + env.get('PATH', '')
    return env

def check_model_exists():
    root = Path(__file__).parent
    model_path = root / 'ml_model' / 'model.pkl'
    if not model_path.exists():
        log("[!] ML model not found, training now...", Colors.YELLOW)
        train_script = root / 'ml_model' / 'train_model.py'
        if train_script.exists():
            try:
                subprocess.run([get_python(), str(train_script)], check=True, cwd=root)
                log("[OK] Model trained successfully", Colors.GREEN)
            except subprocess.CalledProcessError:
                log("[!] Model training failed, continuing anyway...", Colors.YELLOW)
        else:
            log("[!] No training script found, continuing without model...", Colors.YELLOW)

def check_npm_installed(env):
    try:
        subprocess.run(
            'npm --version', capture_output=True, check=True,
            env=env, shell=True
        )
        return True
    except (FileNotFoundError, subprocess.CalledProcessError):
        return False

def install_backend_deps():
    backend_path = Path(__file__).parent / 'backend'
    log("\n[*] Checking backend dependencies...", Colors.CYAN)
    try:
        subprocess.run(
            [get_pip(), 'install', '-r', 'requirements.txt', '--quiet'],
            cwd=backend_path, check=True
        )
        log("[OK] Backend dependencies ready", Colors.GREEN)
    except subprocess.CalledProcessError as e:
        log(f"[ERROR] Failed to install backend deps: {e}", Colors.RED)

def install_frontend_deps(env):
    frontend_path = Path(__file__).parent / 'frontend-react'
    node_modules = frontend_path / 'node_modules'
    if not node_modules.exists():
        log("\n[*] Installing frontend dependencies (npm install)...", Colors.CYAN)
        try:
            subprocess.run(
                'npm install', cwd=frontend_path, check=True,
                capture_output=True, shell=True, env=env
            )
            log("[OK] Frontend dependencies installed", Colors.GREEN)
        except subprocess.CalledProcessError as e:
            log(f"[ERROR] Failed to install frontend deps: {e}", Colors.RED)
            sys.exit(1)
        except FileNotFoundError:
            log("[ERROR] npm not found!", Colors.RED)
            sys.exit(1)

def kill_existing_ports():
    if sys.platform != 'win32':
        return
    for port in [5000, 3000]:
        try:
            result = subprocess.run(
                f'netstat -ano | findstr :{port} | findstr LISTENING',
                shell=True, capture_output=True, text=True
            )
            for line in result.stdout.strip().split('\n'):
                parts = line.split()
                if parts:
                    pid = parts[-1]
                    if pid.isdigit() and int(pid) > 0:
                        subprocess.run(f'taskkill /PID {pid} /F',
                                       shell=True, capture_output=True)
                        log(f"[*] Killed existing process on port {port} (PID {pid})", Colors.YELLOW)
        except Exception:
            pass

def start_backend():
    log("\n[>>] Starting Backend (Flask on port 5000)...", Colors.CYAN)
    backend_path = Path(__file__).parent / 'backend'
    python = get_python()

    process = subprocess.Popen(
        [python, 'app.py'],
        cwd=backend_path,
        stdout=None,  # show output in console
        stderr=None,  # show errors in console
    )
    log(f"[OK] Backend process started (PID: {process.pid})", Colors.GREEN)
    return process

def start_frontend(env):
    log("\n[>>] Starting Frontend (React Vite on port 3000)...", Colors.CYAN)
    frontend_path = Path(__file__).parent / 'frontend-react'

    try:
        process = subprocess.Popen(
            'npm run dev',
            cwd=frontend_path,
            stdout=None,  # show output in console
            stderr=None,  # show errors in console
            shell=True,
            env=env
        )
        log(f"[OK] Frontend process started (PID: {process.pid})", Colors.GREEN)
        return process
    except FileNotFoundError:
        log("[ERROR] npm not found!", Colors.RED)
        log("Please install Node.js from: https://nodejs.org/", Colors.RED)
        sys.exit(1)

def wait_for_server(port, name, max_attempts=40):
    import socket

    log(f"[~] Waiting for {name} on port {port}...", Colors.YELLOW)
    for _ in range(max_attempts):
        for family, addr in [(socket.AF_INET, '127.0.0.1'), (socket.AF_INET6, '::1')]:
            try:
                sock = socket.socket(family, socket.SOCK_STREAM)
                sock.settimeout(1)
                result = sock.connect_ex((addr, port))
                sock.close()
                if result == 0:
                    log(f"[OK] {name} is ready on port {port}!", Colors.GREEN)
                    return True
            except Exception:
                pass
        time.sleep(0.5)

    log(f"[ERROR] {name} failed to start on port {port}", Colors.RED)
    return False

def open_browser():
    log("\n[*] Opening browser...", Colors.CYAN)
    time.sleep(1)
    url = 'http://localhost:3000'
    try:
        webbrowser.open(url)
        log(f"[OK] Opened {url} in default browser", Colors.GREEN)
    except Exception as e:
        log(f"[!] Could not open browser: {e}. Visit: {url}", Colors.YELLOW)

def main():
    print(Colors.BOLD + "=" * 60)
    print("  VetDiagno - Animal Disease Prediction System")
    print("  Unified Application Launcher")
    print("=" * 60 + Colors.END)

    root_dir = Path(__file__).parent
    os.chdir(root_dir)

    env = setup_environment()

    check_model_exists()

    if not check_npm_installed(env):
        log("[ERROR] npm not found!", Colors.RED)
        log("Please install Node.js from: https://nodejs.org/", Colors.RED)
        sys.exit(1)

    install_backend_deps()
    install_frontend_deps(env)

    kill_existing_ports()

    processes = []

    try:
        backend_process = start_backend()
        processes.append(backend_process)

        time.sleep(2)

        frontend_process = start_frontend(env)
        processes.append(frontend_process)

        backend_ready = wait_for_server(5000, 'Backend')
        frontend_ready = wait_for_server(3000, 'Frontend')

        if backend_ready and frontend_ready:
            open_browser()
            print("\n" + Colors.BOLD + Colors.GREEN + "=" * 60)
            print("  VetDiagno is running!")
            print("  Frontend:  http://localhost:3000")
            print("  Backend:   http://localhost:5000")
            print("  Press Ctrl+C to stop both servers")
            print("=" * 60 + Colors.END + "\n")
        else:
            log("\n[!] One or more servers failed to start.", Colors.RED)
            log("Check the error messages above.", Colors.RED)

        # Keep running until both servers exit or user presses Ctrl+C
        backend_exited = False
        frontend_exited = False
        while True:
            time.sleep(2)
            if not backend_exited and backend_process.poll() is not None:
                backend_exited = True
                log("[!] Backend process exited", Colors.YELLOW)
            if not frontend_exited and frontend_process.poll() is not None:
                frontend_exited = True
                log("[!] Frontend process exited", Colors.YELLOW)
            if backend_exited and frontend_exited:
                log("[!] Both servers stopped", Colors.RED)
                break

    except KeyboardInterrupt:
        log("\n\n[-] Shutting down...", Colors.YELLOW)

    finally:
        for process in processes:
            try:
                process.terminate()
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
            except Exception:
                pass
        log("[OK] All processes stopped", Colors.GREEN)

if __name__ == '__main__':
    main()
