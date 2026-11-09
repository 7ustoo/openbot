  /** Only for a form: the id of a choice field that the footer shows as a small select. */
  footerFieldId?: string | undefined;
/** The card for any blocking block type: confirm, choice or form. An old quick replies block shows as a choice. */
      <Match when={(props.spec.type === "choice" || props.spec.type === "quick_replies") && props.spec}>
        {(spec) => <UiFormBlock {...shared} spec={spec()} footerFieldId={props.footerFieldId} />}
