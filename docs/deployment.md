# Deployment

FraudLens is a demonstration, not a production fraud service. Do not upload
real customer or payment-card data. The application stores batches only in
one process's memory; a restart, deployment, or idle shutdown deletes them.

## Render

The [Blueprint](https://render.com/docs/blueprint-spec) in `render.yaml` builds
the Dockerfile from this repository and runs one free web service. No secrets
or additional environment variables are required.

1. Sign in to [Render](https://dashboard.render.com/) and connect GitHub with
   access to `josi1219/FraudLens`.
2. Select **New > Blueprint**, choose the repository and `main`, and review the
   service and free plan before applying. Render will build and deploy it.
3. Wait for the service to become live. Open its `onrender.com` URL and check
   the upload, demo, review, and model pages.
4. From the repository root, test the deployed URL:

   ```powershell
   .\.venv\Scripts\python.exe scripts\smoke.py https://YOUR-SERVICE.onrender.com --frontend --wait 180
   ```

5. Record the service URL and smoke-test result in your project notes. Time
   cold starts separately if you want to report a measured value. Further
   commits to `main` trigger deployments.

Render's [free-tier limits](https://render.com/docs/free) include idle
spin-down and monthly usage limits. Cold starts may take a minute. Check the
current billing and service limits before deploying.

## Local container

```powershell
.\scripts\docker-run.ps1 -Detach
.\.venv\Scripts\python.exe scripts\smoke.py http://localhost:8000 --frontend --wait 120
docker stop fraudlens
```

`docker-run.ps1` builds the image and starts one worker. The container uses
`PORT` (default `8000`) and the committed artifacts; raw training data is not
included. The script's `-Port` selects the host port.

## Alternatives

- [Fly.io](https://fly.io/docs/): create an app from the repository with
  `fly launch --no-deploy`, set the service `internal_port` to `8000` in the
  generated configuration, then run `fly deploy`. Check current pricing before
  creating resources.
- [Hugging Face Docker Spaces](https://huggingface.co/docs/hub/spaces-sdks-docker):
  create a Docker Space from this code, configure its Space README with
  `sdk: docker` and `app_port: 8000`, and keep `PORT=8000`. Check resource and
  sleep limits for the chosen hardware.

Neither alternative has been deployed or verified for this repository.
