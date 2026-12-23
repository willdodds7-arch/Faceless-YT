# Give the pipeline access to YouTube

Do this once, in a browser. Never paste these values into a chat, an issue or a file: they go straight from Google into the settings pages named here.

Before you start, the channel must exist and its phone number must be verified, or custom thumbnails are refused.

## 1. Create the Google project

1. Sign in with the Google account that owns the channel and open the [Personal mode page](https://console.cloud.google.com/auth/overview/personal). Personal cannot be changed later, and only this account will be able to use the project.
2. Choose **Web application**. Under authorised redirect URIs, add `https://developers.google.com/oauthplayground`.
3. Continue, then keep the **Client ID** and **Client secret** window open. The full secret is shown only once.
4. In the same project, enable the [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) and the [YouTube Analytics API](https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com).

## 2. Sign in once

1. Open the [OAuth Playground](https://developers.google.com/oauthplayground/), which is Google's own tool.
2. Click the gear. Tick **Use your own OAuth credentials** and paste the Client ID and Client secret. Keep the flow **Server-side** and the access type **Offline**.
3. In Step 1, paste this into the box for your own scopes, then click **Authorize APIs**:

   `https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/yt-analytics.readonly`

4. Sign in and pick the channel. If you are asked to choose between your name and the channel, choose the channel.
5. In Step 2, click **Exchange authorization code for tokens** and copy the **Refresh token**.

If you see `redirect_uri_mismatch`, wait a few minutes and try again.

## 3. Store the three values

In the repository, open Settings, then Secrets and variables, then Actions, and add three repository secrets:

| Name | Value |
| --- | --- |
| `YOUTUBE_CLIENT_ID` | Client ID |
| `YOUTUBE_CLIENT_SECRET` | Client secret |
| `YOUTUBE_REFRESH_TOKEN` | Refresh token |

To test, open Actions, then Publish, then Run workflow with **test access**. It prints the channel's name and changes nothing.

## 4. Let the weekly run post by itself

The host's voice never goes through GitHub's machines, so the weekly run posts from its own cloud session. Add the same three names and values as environment variables in the project's cloud environment settings. They reach the next session that starts. Anyone who can use that environment can read them.

To withdraw access at any time, remove the project under [your Google account's connections](https://myaccount.google.com/connections).
