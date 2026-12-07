## DevOps

- CI: `.github/workflows/ci.yml` (install, lint, test, build, docker build, smoke test)
- Docker: `docker build -t campus-clinic .` then `docker run -p 8080:80 campus-clinic` (http://localhost:8080)
- Health check: `/health` returns `ok`
- Live demo: [paste URL here]
- Branching: `main` (stable) <- `develop` (integration) <- `feature/*`, `chore/*`, `docs/*`; every merge via pull request with CI green.
