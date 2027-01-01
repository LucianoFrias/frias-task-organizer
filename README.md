# Frias Task Organizer

A desktop app for creating, editing, completing, and deleting tasks. The interface uses Electron, HTML, CSS, and JavaScript. Python handles task operations and stores data locally in `tasks.json`.

## Requirements

- Windows 10 or later.
- Node.js LTS (includes npm).
- Python 3.10 or later, available through the `py` launcher.
- Internet access to download Electron during setup.

## Quick setup on Windows

Open PowerShell in the project folder and run:

```powershell
./setup.ps1
```

The setup script checks for Node.js, Python, and `winget`. If Node.js or Python is missing and `winget` is available, it offers to install them. Windows may request permission to install system software. If a prerequisite was just installed, close and reopen PowerShell, then run `./setup.ps1` again so the new PATH is loaded.

The script installs the project's npm dependencies. To launch the app afterward:

```powershell
npm start
```

## Manual setup

Install Node.js LTS and Python 3.10 or later, then verify they are available in PowerShell:

```powershell
node --version
npm --version
py --version
```

Clone the repository and install its dependencies:

```powershell
git clone <REPOSITORY-URL>
cd frias-task-organizer
npm ci
npm start
```

## Linux setup

Install Git, Node.js LTS with npm, and Python 3.10 or later using your distribution's package manager. For Ubuntu or Debian, for example:

```bash
sudo apt update
sudo apt install git nodejs npm python3
```

For Fedora:

```bash
sudo dnf install git nodejs npm python3
```

Check that the commands are available:

```bash
node --version
npm --version
python3 --version
```

Clone the repository, install the npm dependencies, and start the desktop app:

```bash
git clone <REPOSITORY-URL>
cd frias-task-organizer
npm ci
npm start
```

Electron needs a graphical desktop session. Some minimal Linux installations may also need desktop libraries used by Electron; install any packages named in Electron's missing-library error using your distribution's package manager. If the Python command on your system is `python` instead of `python3`, set `PYTHON=python` before starting the app.

If npm reports that Electron's install script was blocked, approve and rebuild Electron (PowerShell):

```powershell
npm install-scripts approve electron
npm rebuild electron --foreground-scripts
```

## Running tests

From the project root, run all test suites with

```bash
npm test
```

This runs the Python unit tests, JavaScript date-format tests, and the Electron startup smoke check. The smoke check opens the app and requires a graphical desktop session. The command returns a nonzero exit code if any suite fails.

## Task data

Tasks are stored in `tasks.json` in the project root. The file is created when the app first saves a task and is ignored by Git, so personal task data is not committed.

## Project structure

```text
electron/                  Electron main process and secure preload bridge
src/renderer/              HTML, CSS, and JavaScript interface
src/task-organizer/        Python task service and storage
tasks.json                 Local task data (created by the app)
setup.ps1                  Windows prerequisite and dependency setup
```

## Notes

- `run.ps1` launches the app after Electron and Python are installed.
- `setup.ps1` installs project dependencies; it does not package the app into an installer.
- `run.ps1` and `setup.ps1` are Windows-specific. On other platforms, install Node.js and Python manually, install npm dependencies, and run `npm start`.
