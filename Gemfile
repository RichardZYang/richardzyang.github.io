source "https://rubygems.org"

# Plain Jekyll with a handful of official plugins. The site has its own
# layouts and stylesheet, so no theme gem is needed.
#
#   bundle install
#   bundle exec jekyll serve
gem "jekyll", "~> 4.3"

# `jekyll serve` on Ruby 3+
gem "webrick"

group :jekyll_plugins do
  gem "jekyll-seo-tag"      # titles, descriptions, canonical URLs, Open Graph
  gem "jekyll-sitemap"      # /sitemap.xml
  gem "jekyll-redirect-from" # keeps old URLs (/projects/, /about_me/) working
end

gem "tzinfo-data", platforms: [:windows, :jruby]
gem "wdm", platforms: [:windows]
