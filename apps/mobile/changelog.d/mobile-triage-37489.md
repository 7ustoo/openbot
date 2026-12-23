### Fixed

- Connect to your server faster when the first connection to the OpenBot connection service stalls.
  The app now starts a second connection after 3 seconds and uses the one that opens first. Before,
  it could stay on "Reconnecting" for 30 seconds before it tried again. This does not help when the
  phone has no working network.
