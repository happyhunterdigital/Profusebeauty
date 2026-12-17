# marketing-bridge

Installs the **Smart Marketing Engine Bridge** plugin on the live WordPress
store (`profusebeauty.co.za`) via the `install-bridge` GitHub Actions workflow.
The relay exists because the local machine's IP (`165.165.108.84`) is banned by
the host firewall, so direct wp-admin access times out.

- `pme-bridge/pme-bridge.php` — WooCommerce event forwarding (Started Checkout,
  Placed Order, Ordered Product, Fulfilled, Refunded), `[pme_form]` shortcode,
  Settings → PME Bridge screen. Engine base URL and site key are baked in as
  defaults so activation alone wires it up.

## Secrets (repository)

| Secret | Value |
|---|---|
| `WP_URL` | `https://profusebeauty.co.za` |
| `WP_USER` | wp-admin administrator username |
| `WP_PASS` | wp-admin administrator password |

## Run

```powershell
gh workflow run install-bridge.yml -f mode=install   # upload + activate + verify
gh workflow run install-bridge.yml -f mode=status    # verify only
gh run watch
```

## Notes

- Baked engine URL is a local serveo tunnel — it lives only while the tunnel
  runs on the local PC. For a permanent install, re-bake the URL to a hosted
  engine and re-run the workflow (or edit Settings → PME Bridge after the IP
  ban is lifted).
- Wordfence may block the runner's login on first use; the workflow then fails
  with a `wp-diagnostics` artifact showing exactly where.
- Pushes to `main` that only touch this folder should use `[skip ci]` so the
  Firebase deploy pipeline is not triggered.
