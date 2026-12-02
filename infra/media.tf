# How Media files are stored and cached (docs/adr/0006).

locals {
  media_bucket = "walterspieler-media"
  media_host   = "media.walterspieler.dev"
  one_year     = 31536000
}

# Location, storage class and jurisdiction are left to the bucket: none can
# change after creation, and declaring one could only ask for a replacement.
resource "cloudflare_r2_bucket" "media" {
  account_id = var.account_id
  name       = local.media_bucket

  # Every image of the site lives here.
  lifecycle {
    prevent_destroy = true
  }
}

# A zone has one ruleset per phase, so each of these two owns its whole phase:
# a rule added in the dashboard is removed by the next apply.
#
# Changing a ruleset's name, kind or phase replaces it, and Media would go
# uncached in between: prevent_destroy turns that plan into an error.
resource "cloudflare_ruleset" "cache_settings" {
  zone_id = var.zone_id
  name    = "default"
  kind    = "zone"
  phase   = "http_request_cache_settings"

  rules = [
    {
      description = "Media on R2: a stored file never changes, so cache it for a year; never cache a missing one"
      expression  = "(http.host eq \"${local.media_host}\")"
      action      = "set_cache_settings"
      action_parameters = {
        cache       = true
        browser_ttl = { mode = "respect_origin" }
        edge_ttl = {
          mode    = "override_origin"
          default = local.one_year
          status_code_ttl = [
            { status_code_range = { from = 200, to = 299 }, value = local.one_year },
            # -1 is "do not store": a file requested before its upload must not stay missing.
            { status_code_range = { from = 300 }, value = -1 },
          ]
        }
      }
    },
  ]

  lifecycle {
    prevent_destroy = true
  }
}

resource "cloudflare_ruleset" "response_headers" {
  zone_id = var.zone_id
  name    = "default"
  kind    = "zone"
  phase   = "http_response_headers_transform"

  rules = [
    {
      description = "Media on R2: browsers keep a stored file for a year"
      expression  = "(http.host eq \"${local.media_host}\" and http.response.code eq 200)"
      action      = "rewrite"
      action_parameters = {
        headers = {
          "Cache-Control" = {
            operation = "set"
            value     = "public, max-age=${local.one_year}, immutable"
          }
        }
      }
    },
  ]

  lifecycle {
    prevent_destroy = true
  }
}

resource "cloudflare_tiered_cache" "smart" {
  zone_id = var.zone_id
  value   = "on"
}
