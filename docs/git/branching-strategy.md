# Git Branching Strategy

## 1. Purpose
This document describes the Git branching strategy used in the Campus Clinic Appointment and Service Queue System project to organize development, maintain code quality, and support collaboration.

## 2. Branch Structure

| Branch | Purpose |
|---|---|
| `main` | Contains the stable version of the application. |
| `develop` | Integration branch for completed features before release. |
| `feature/*` | Used to develop individual application features. |

## 3. Development Workflow

1. Developers create a feature branch from `develop`.
2. New features are developed and tested in their respective feature branches.
3. Completed features are pushed to GitHub.
4. A Pull Request (PR) is created to merge the feature branch into `develop`.
5. After integration testing, `develop` can be merged into `main` for release.

## 4. Current Repository Branches

- `main`
- `develop`
- `feature/appointment-management`

## 5. Git Commit Convention

The project uses the following commit message format:

- `feat:` for new features.
- `fix:` for bug fixes.
- `docs:` for documentation changes.
- `test:` for testing-related changes.
- `refactor:` for code improvements.

Example:

`feat: create initial campus clinic dashboard`

## 6. Repository

GitHub Repository: https://github.com/darazzhra/campus-clinic-system