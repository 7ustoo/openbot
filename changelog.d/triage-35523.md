### Fixed

- An agent can read, wait for and click the content of a web page that shows it but hides it from
  screen readers, also when a small part of the page stays readable, such as a page title or a
  header. Before, after a move inside some web apps, the agent saw only the page title, a wait for
  text on the page timed out, and a click on a button by its name failed. In this case the agent
  sees the controls with the state `hidden-by-page:true`. A page with controls that the agent can
  already use, and a page with an open modal dialog, do not change.
