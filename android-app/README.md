# OX+ NEWS Android App

This Android app wraps the official OX+ NEWS website:
https://ox-plus-news.oxplusnews.workers.dev/

## Build
The GitHub Actions workflow at `.github/workflows/build-android-apk.yml` builds a debug APK whenever files in `android-app/` change, or when manually started.

Download the APK from the successful workflow run's Artifacts section. The APK is unsigned for Play Store distribution and intended for direct testing/installation.
