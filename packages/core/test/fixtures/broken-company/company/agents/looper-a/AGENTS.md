---
name: Looper A
slug: looper-a
title: Reports to B
manager: looper-b
plan: starter
skills: [no-such-skill]
tools: [no_such_tool, check_label, shopify.update_price]
triggers:
  - { on: order.teleported, title: "Unknown event" }
  - { cron: "every morning", title: "Bad cron" }
---
