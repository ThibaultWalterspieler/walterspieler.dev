terraform {
  required_version = "1.17.2"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "5.29.0"
    }
  }

  # State lives in an R2 bucket of its own, through R2's S3 API. The endpoint
  # holds the account id, so it comes from AWS_ENDPOINT_URL_S3, with the bucket's
  # keys in AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.
  backend "s3" {
    bucket = "walterspieler-tfstate"
    key    = "cloudflare.tfstate"
    region = "auto"

    # R2 is not AWS: no regions, no STS, no account lookup, path-style only.
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
    use_path_style              = true
  }
}

# The API token comes from CLOUDFLARE_API_TOKEN.
provider "cloudflare" {}
