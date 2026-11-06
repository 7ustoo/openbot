  /** Only for a form: the id of a choice field that the footer shows as a small select. */
  footerFieldId?: string | undefined;
        {(spec) => <UiFormBlock {...shared} spec={spec()} footerFieldId={props.footerFieldId} />}
