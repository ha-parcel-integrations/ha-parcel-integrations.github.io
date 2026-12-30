---
hide:
  - navigation
  - toc
description: >-
  Package tracking in Home Assistant for every carrier — PostNL, DHL, DPD, GLS,
  PostNord, Hermes, Packeta and more. Track parcels and packages with one set of
  sensors, events and automations.
---

<div class="parcel-hero" markdown>
<div class="parcel-hero__text" markdown>

# Package tracking in Home Assistant

Over 100 carriers, one way of working. Every integration reports your parcels in
the same format, so your automations and dashboards work the same no matter who
delivers.

[Browse the carriers :material-arrow-right:](carriers.md){ .md-button .md-button--primary }
[Get started](install.md){ .md-button }

</div>
<div class="parcel-demo" role="img" aria-label="Example: parcels from PostNL, DHL and GLS in one list, each with the same kind of status">
<div class="parcel-demo__row">
<img src="/assets/icons/postnl.png" alt="">
<span class="parcel-demo__name" data-search-exclude>PostNL<small>14:10 – 15:10</small></span>
<span class="parcel-demo__status" data-search-exclude>Out for delivery</span>
<span class="parcel-demo__track" data-step="3"><i></i><i></i><i></i><i></i></span>
</div>
<div class="parcel-demo__row">
<img src="/assets/icons/dhl.png" alt="">
<span class="parcel-demo__name" data-search-exclude>DHL<small>Tomorrow</small></span>
<span class="parcel-demo__status" data-search-exclude>In transit</span>
<span class="parcel-demo__track" data-step="2"><i></i><i></i><i></i><i></i></span>
</div>
<div class="parcel-demo__row">
<img src="/assets/icons/gls.png" alt="">
<span class="parcel-demo__name" data-search-exclude>GLS<small>Yesterday, 11:42</small></span>
<span class="parcel-demo__status" data-search-exclude>Delivered</span>
<span class="parcel-demo__track" data-step="4"><i></i><i></i><i></i><i></i></span>
</div>
</div>
</div>

## How the pieces fit

<div class="grid cards" markdown>

-   :material-truck-delivery: **Carrier integrations**

    ---

    One per carrier, each fully standalone. Talks to its own API and normalises
    the result into the shared parcel shape and `ParcelStatus` values.

    [:octicons-arrow-right-24: See all carriers](carriers.md)

-   :material-set-merge: **Parcel Aggregator** *(optional)*

    ---

    Only if you run several carriers. Reads what they already publish and
    re-emits it merged: summed sensors, one `next_delivery`, one event stream.

    [:octicons-arrow-right-24: Set it up](install.md#2-optional-add-the-aggregator)
    · [:octicons-arrow-right-24: On GitHub](https://github.com/ha-parcel-integrations/ha-parcel-aggregator)

-   :material-file-document-outline: **The contract**

    ---

    Eight status values, one parcel shape, four events. The thing that makes a
    carrier-agnostic automation possible at all.

    [:octicons-arrow-right-24: Read the contract](contract.md)

-   :material-lightbulb-on: **Cookbook**

    ---

    Ready-to-paste automations and dashboard cards, generated from the examples
    that ship with the aggregator.

    [:octicons-arrow-right-24: Automations](automations.md)
    · [:octicons-arrow-right-24: Dashboard cards](dashboards.md)

</div>

## Missing your carrier?

That is the most useful thing you can tell us.
[Open a carrier request](https://github.com/ha-parcel-integrations/.github/discussions/new?category=carrier-requests)
— writing the code is rarely the blocker, getting real tracking data to confirm
the status vocabulary is. A request from someone who actually receives those
parcels is worth a great deal.

Comfortable with Python? [Build it yourself](build-a-carrier.md) from the
carrier template. The page also explains how a carrier you built joins the
suite.

## Support the project

Every integration here is free and MIT-licensed, and stays that way. Sponsoring
covers what keeping the suite running actually costs — and if that is not for
you, [the ways to help that cost nothing](sponsor.md) are worth as much.

[:simple-githubsponsors: Sponsor on GitHub](https://github.com/sponsors/peter-mdf){ .md-button .md-button--primary }
[:simple-buymeacoffee: Buy me a coffee](https://www.buymeacoffee.com/peter.mdf){ .md-button }

!!! info "Independent project"
    Community-built, MIT-licensed, with no affiliation with or endorsement by
    any parcel carrier. See the [disclaimer](disclaimer.md).
