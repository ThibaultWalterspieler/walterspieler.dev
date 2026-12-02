# Everything in media.tf existed before this configuration. These blocks bring
# it into the state on the first apply and do nothing after it.

data "cloudflare_rulesets" "zone" {
  zone_id = var.zone_id
}

locals {
  # Cloudflare's managed rulesets are listed too; only the zone's own are ours.
  zone_ruleset_ids = {
    for ruleset in data.cloudflare_rulesets.zone.rulesets :
    ruleset.phase => ruleset.id if ruleset.kind == "zone"
  }
}

import {
  to = cloudflare_r2_bucket.media
  id = "${var.account_id}/${local.media_bucket}/default"
}

import {
  to = cloudflare_ruleset.cache_settings
  id = "zones/${var.zone_id}/${local.zone_ruleset_ids["http_request_cache_settings"]}"
}

import {
  to = cloudflare_ruleset.response_headers
  id = "zones/${var.zone_id}/${local.zone_ruleset_ids["http_response_headers_transform"]}"
}

import {
  to = cloudflare_tiered_cache.smart
  id = var.zone_id
}
