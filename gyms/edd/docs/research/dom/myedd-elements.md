
#### c/accountLockedOut element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  |  |  |
| div |  |  | container-fluid white-background main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | help-text edd-mr-bottom |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.label.Account_Locked_Content |
| div |  |  | edd-mr-bottom |  |  |
| button |  |  | edd-btn edd-btn-primary |  |  |
| c-global-footer |  |  |  |  |  |

#### c/alertBanner element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | {dynamic:e.alertClass} |  |  |
| div |  |  | d-flex container justify-content-between |  |  |
| p |  |  | alert-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=e.displayHeaderContent |
| div |  |  | d-lg-none d-md-none |  |  |
| a |  |  |  | data-in=true, data-id=e.id |  |
| span |  |  | ca-gov-icon-close-mark close-icon alert-close |  |  |
| div |  |  | alert-buttons d-none d-md-flex d-lg-flex align-items-start |  |  |
| button |  |  | alert-link | value=a |  |
| a |  |  | alert-close text-decoration-none | data-id=e.id |  |
| span |  |  | ca-gov-icon-close-mark |  |  |
| div |  |  | mobile-close-button d-lg-none d-md-none |  |  |
| button |  |  | alert-link | data-out=true, value=a |  |
| c-app-modal |  |  |  | data-id="childModal" | headerName=t.modalHeader, modalSize="small" |
| div | modal-content-id-1-{n} (LWC gid) |  |  |  |  |
| p |  |  | body-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.modalBody |
| div |  |  | slds-text-align--right |  |  |
| button |  |  | edd-btn edd-btn-primary slds-p-around_xx-small | data-id=closeButton |  |

#### c/appModal element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | slds-is-absolute |  |  |
| section |  |  | {dynamic:t.wrapperStyle} | role="dialog", tabindex="-1", aria-modal="true", aria-labelledby=modalHeader-{n} (LWC gid), aria-describedby=modalBody-{n} (LWC gid), data-id="modalWrapper" |  |
| div |  |  | slds-modal-container-margin slds-modal__container slds-clearfix |  |  |
| header |  |  | {dynamic:t.headerStyle} |  |  |
| button |  |  |  | title="Close", on=click |  |
| lightning-icon |  |  | icon-style |  | iconName="utility:close", size="small" |
| span |  |  | slds-assistive-text |  |  |
| h2 | modalHeader-{n} (LWC gid) |  |  | tabindex="-1" |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.headerName |
| div | modalBody-{n} (LWC gid) |  |  | data-id="content", tabindex="-1" |  |
| footer |  |  | slds-modal__footer | data-id="footer" |  |
| div |  |  | slds-backdrop slds-backdrop_open |  |  |

#### c/benefitsAppEntitlement element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| button |  | t.appDetailScreen.ui_claimant.name | edd-btn edd-btn-primary button-width button-service-styles |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| button |  | t.appDetailScreen.sdi_claimant.name | edd-btn edd-btn-primary button-width button-service-styles |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| button |  | t.appDetailScreen.bos_payee.name | edd-btn edd-btn-primary button-width button-service-styles |  |  |

#### c/bosPayee element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.errorHeader, body=t.errorMessage, enableAutoScroll=!0 |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| div |  |  | edd-mr-bottom help-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.label.Boss_Payee_Information_Message |
| div |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=claimantId-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | claimantId-{n} (LWC gid) | "claimantId" |  | type="text", data-comp="claimantId", data-id="claimantId", variant="label-hidden", aria-describedby=claimantIdAlert-{n} (LWC gid), on=input | value=t.userDetails.claimantId |
| p | claimantIdAlert-{n} (LWC gid) |  | edd-alert-textPlanNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=letterId-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | letterId-{n} (LWC gid) | "letterId" |  | type="text", data-comp="letterId", data-id="letterId", variant="label-hidden", aria-describedby=letterIdAlert-{n} (LWC gid), on=input | value=t.userDetails.letterId |
| p | letterIdAlert-{n} (LWC gid) |  | edd-alert-textPlanNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-date-picker |  |  |  | data-id="dob", on=change | label=t.label.Date_of_Birth_Field_Label, showIcon=!0, required=!0, name="dob", id=dob-{n} (LWC gid) |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |

#### c/button element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| button |  | e.name | {dynamic:e.buttonClassList} | on=click |  |
| div |  |  | d-flex align-items-center justify-content-center |  |  |

#### c/card element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | {dynamic:t.card} | data-id=t.computedScrollId, tabindex="-1" |  |
| h2 | cardTitle-{n} (LWC gid) |  |  |  |  |
| span |  |  |  | aria-hidden=true |  |
| span |  |  | card-title-text |  |  |
| div | cardBody-{n} (LWC gid) |  |  |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.link.warningLabelPrefix, disableLinkify=!0 |
| lightning-formatted-rich-text |  |  |  |  | value=t.link.warningLabelSuffix, disableLinkify=!0 |
| lightning-formatted-rich-text |  |  |  |  | value=t.body, disableLinkify=!0 |

#### c/datePicker element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | form-group |  |  |
| label | o |  |  | for=o |  |
| span |  |  | required-label |  |  |
| div |  |  | input-group |  |  |
| input | o | t.name | form-control edd-input datepicker | type=text, placeholder=t.placeholder, aria-labelledby=o, aria-describedby=o, aria-invalid=t.hasError |  |
| div |  |  | input-group-append | aria-hidden=true |  |
| span | basic-addon2-{n} (LWC gid) |  | input-group-text datepicker-toggle |  |  |
| i |  |  | ca-gov-icon-calendar |  |  |
| span | dateFormat-{n} (LWC gid) |  | form-text text-muted body-text |  |  |
| p | o |  | {dynamic:t.errorClass} | role="alert", aria-live="assertive" |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |

#### c/enhancedDropdown element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | slds-assistive-text | aria-live=assertive, role=status, data-id=srAnnouncer |  |
| div |  |  | form-group |  |  |
| label | i |  | form-control-label pb-2 |  |  |
| span |  |  | required-label |  |  |
| p |  |  | body-text edd-mr-bottom |  |  |
| div |  |  | slds-form-element |  |  |
| div |  |  | slds-form-element__control |  |  |
| div |  |  | slds-combobox_container |  |  |
| div | dropbox1-{n} (LWC gid) |  |  | on=click,keydown |  |
| div |  |  | slds-combobox__form-element slds-input-has-icon slds-input-has-icon_right | role="none" |  |
| div | i |  |  | role="combobox", tabindex="0", aria-labelledby=i, aria-controls=i, aria-haspopup="listbox", aria-expanded=t.isDropdownOpen, aria-invalid=t.hasError, aria-describedby=i, aria-activedescendant=i |  |
| div |  |  | selected-display-wrapper |  |  |
| span |  |  | option-row |  |  |
| span |  |  | state-code |  |  |
| span |  |  | separator |  |  |
| span |  |  | state-label |  |  |
| span |  |  | slds-truncate |  |  |
| span |  |  | slds-icon_container slds-icon-utility-down slds-input__icon slds-input__icon_right icon-container |  |  |
| lightning-icon |  |  | slds-icon slds-icon slds-icon_x-small slds-icon-text-default icon-style |  | iconName="utility:down", size="x-small", ariaHidden="true" |
| div | i |  |  | role="listbox" |  |
| div |  |  | top-spacer |  |  |
| ul |  |  | slds-listbox slds-listbox_vertical |  |  |
| li |  |  |  | role="presentation", data-value=e.value, data-label=e.label, data-option="drop", tabindex="-1", on=mousedown,click,keypress |  |
| div | i |  |  | role="option", aria-selected=e.isSelected |  |
| span |  |  | option-row |  |  |
| span |  |  | state-code |  |  |
| span |  |  | separator |  |  |
| span |  |  | state-label |  |  |
| span |  |  | option-row-country |  |  |
| span |  |  | country-label |  |  |
| hr |  |  | slds-divider_vertical hr-separator | role=separator |  |
| p | i |  | edd-alert-text text-danger d-flex pt-2 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | slds-form-element |  |  |
| div |  |  | slds-form-element__control |  |  |
| div |  |  | slds-combobox_container |  |  |
| div | dropbox2-{n} (LWC gid) |  |  | on=click,keydown |  |
| div |  |  | slds-combobox__form-element slds-input-has-icon slds-input-has-icon_right | role="none" |  |
| div | i |  |  | role="combobox", tabindex="0", aria-labelledby=i, aria-controls=i, aria-haspopup="listbox", aria-expanded=t.isDropdownOpen, aria-invalid=t.hasError, aria-describedby=i, aria-activedescendant=i |  |
| div |  |  | selected-display-wrapper |  |  |
| span |  |  | option-row |  |  |
| span |  |  | state-code |  |  |
| span |  |  | separator |  |  |
| span |  |  | state-label |  |  |
| span |  |  | slds-truncate |  |  |
| span |  |  | slds-icon_container slds-icon-utility-down slds-input__icon slds-input__icon_right icon-container |  |  |
| lightning-icon |  |  | slds-icon slds-icon slds-icon_x-small slds-icon-text-default icon-style |  | iconName="utility:down", size="x-small", ariaHidden="true" |
| div | i |  |  | role="listbox" |  |
| div |  |  | top-spacer |  |  |
| ul |  |  | slds-listbox slds-listbox_vertical | role="group" |  |
| li |  |  | slds-listbox__item | role=presentation |  |
| div | i |  | listboxoption-state groupname-style | role=presentation |  |
| span |  |  | prefix |  |  |
| li |  |  |  | role="presentation", data-value=e.value, data-label=e.label, data-option="drop", tabindex="-1", on=mousedown,click,keypress |  |
| div | i |  |  | role="option", aria-selected=e.isSelected |  |
| span |  |  | option-row |  |  |
| span |  |  | state-code |  |  |
| span |  |  | separator |  |  |
| span |  |  | state-label |  |  |
| span |  |  | option-row-country |  |  |
| span |  |  | country-label |  |  |
| hr |  |  | slds-divider_vertical hr-separator | role=separator |  |
| p | i |  | edd-alert-text text-danger d-flex pt-2 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |

#### c/enrollMFA element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="enrollmfa" |
| div |  |  | container-fluid main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 left-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| div |  |  | edd-form-information |  |  |
| c-enroll-s-m-s-factor |  |  |  | on=pendingresponse | isSmsFactor=t.enrollTextScreen, hashEmail=t.hashingEmail, userId=t.userId, languageChosen=t.languageChosen, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=submitcode,resendnewcode,redirecttoprevious | title=t.label.verify_sms_header, bodyMsg=t.verifybodyWithPhone, label=t.label.verify_sms_input, btnName="Submit", btnType="primary", btnLabel=t.label.Registration_Submit, factorType="sms", factorId=t.enrollSmsFactorId, anchorContent=t.label.Text_again, anchorContentTwo=t.label.text_a_different_number, appendtxt=t.label.Or, anchorLabel=t.label.Authentication_Text_Factor_Question, isModalActive=t.isModalActive |
| c-message |  |  |  | on=submit | header=t.label.Enrollment_verify_header, body=t.label.Enrollment_Verified_Text, type="primary", label=t.label.Verify_Success_button, name=t.label.Verify_Success_button, isModalActive=t.isModalActive |
| c-message |  |  |  | on=redirecttooptionscreen,resendnewcode | header=t.label.Enroll_verify_identity_header, body=t.label.MFAEnrollment_Text_Code_Expired_Message, type="primary", label=t.label.Expired_Page_Text_Again_Button, name="Text Again", showLink=!0, icon=t.authenticationButtonTextIcon, anchorLabel=t.label.verification_option, factorType="sms", factorId=t.enrollSmsFactorId, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=submitcode,resendnewcode,redirecttoprevious | title=t.label.Verify_Enter_The_Code_You_Received, bodyMsg=t.verifybodyWithPhone, label=t.label.verify_sms_input, btnName="Submit", btnType="primary", btnLabel=t.label.Registration_Submit, factorType="sms", showCard=t.showResendCode, cardType="error", failedHeader=t.label.card_header_error, failedMsg=t.label.card_body_msg, factorId=t.enrollSmsFactorId, anchorContent=t.label.Text_again, anchorContentTwo=t.label.text_a_different_number, appendtxt=t.label.Or, anchorLabel=t.label.Authentication_Text_Factor_Question, isModalActive=t.isModalActive |
| c-enroll-s-m-s-factor |  |  |  | on=valid | languageChosen=t.languageChosen, isCallFactor=t.booleanTrue, hashEmail=t.hashingEmail, userId=t.userId, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=submitcode,callagain,callwithanothernumber | title=t.label.Verify_Enter_The_Code_You_Received, anchorLabel=t.label.Verify_page_link_Didnt_Didnt_get_the_call, anchorContent=t.label.Verify_Page_call_again, anchorContentTwo=t.label.Verify_page_link_call_diff_phone_number, appendtxt=t.label.Verify_Page_Append_Txt, bodyMsg=t.bodymsg, label=t.label.verify_sms_input, decodedPhoneNumber=t.userPhoneNumber, btnName="Submit", required="true", btnType="primary", btnLabel=t.label.Registration_Submit, factorType="call", userId=t.userId, factorId=t.callFactorId, isModalActive=t.isModalActive |
| c-message |  |  |  | on=submit | header=t.label.Enrollment_verify_header, body=t.label.Enrollment_verify_body, type="primary", label=t.label.Verify_Success_button, name=t.label.Verify_Success_button, isModalActive=t.isModalActive |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-message |  |  |  | on=resendnewcode,submit,redirecttooptionscreen | header=t.label.Enroll_verify_identity_header, body=t.label.MFAEnrollment_Call_Code_Expired_Message, type="primary", label=t.label.Verify_Page_call_again, name="Call Again", icon="ca-gov-icon-phone edd-icon", showLink=!0, factorId=t.callFactorId, factorType="call", anchorLabel=t.label.verification_option, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=submitcode,callagain,callwithanothernumber | title=t.label.Verify_Enter_The_Code_You_Received, anchorLabel=t.label.Verify_page_link_Didnt_Didnt_get_the_call, anchorContent=t.label.Verify_Page_call_again, anchorContentTwo=t.label.Verify_page_link_call_diff_phone_number, appendtxt=t.label.Verify_Page_Append_Txt, bodyMsg=t.bodymsg, label=t.label.verify_sms_input, decodedPhoneNumber=t.userPhoneNumber, btnName="Submit", required="true", btnType="primary", btnLabel=t.label.Registration_Submit, factorType="call", userId=t.userId, factorId=t.callFactorId, showCard=t.booleanTrue, cardType="error", failedHeader=t.label.card_header_error, failedMsg=t.label.card_body_msg, isModalActive=t.isModalActive |
| c-app-modal |  |  |  | data-id="childModal" | headerName=t.modalHeader, modalSize="small" |
| div | modal-content-id-1-{n} (LWC gid) |  | slds-modal__content slds-p-around_small |  |  |
| div |  |  | body-text |  |  |
| div |  |  | slds-text-align--right |  |  |
| button |  |  | edd-btn edd-btn-primary slds-p-around_xx-small | data-id=closeButton |  |
| c-app-modal |  |  |  | data-id="childModalResentAgain" | headerName=t.modalHeaderResentAgain, modalSize="small" |
| div | modal-content-id-2-{n} (LWC gid) |  | slds-modal__content slds-p-around_small |  |  |
| div |  |  | body-text |  |  |
| div |  |  | slds-text-align--right |  |  |
| button |  |  | edd-btn edd-btn-primary slds-p-around_xx-small | data-id=closeButton |  |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/enrollSMSFactor element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-message |  |  |  |  | header=t.label.enroll_setup_header, body=t.label.enroll_setup_body |
| span |  |  | required-label edd-mr-bottom |  |  |
| span |  |  | req-text |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=smsPhoneInput-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | smsPhoneInput-{n} (LWC gid) | phone | form-control edd-input user-phone-number | maxlength=14, placeholder=(___) ___ - ____, aria-describedby=smsFactorError-{n} (LWC gid) |  |
| p | smsFactorError-{n} (LWC gid) |  | edd-alert-text text-danger d-none d-flex phone-field-error |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| button |  | smsButton | edd-btn edd-btn-primary | data-type=submit |  |
| div |  |  | d-flex align-items-center justify-content-center |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-message |  |  |  |  | header=t.label.Enroll_Set_Up_By_Voice_Call, body=t.label.Enroll_voice_body_msg |
| span |  |  | required-label edd-mr-bottom |  |  |
| span |  |  | req-text |  |  |
| div |  |  | edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=callPhoneInput-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | callPhoneInput-{n} (LWC gid) | phone | form-control edd-input user-phone-number | maxlength=14, placeholder=(___) ___ - ____, aria-describedby=phoneFactorError-{n} (LWC gid) |  |
| p | phoneFactorError-{n} (LWC gid) |  | edd-alert-text text-danger d-none d-flex phone-field-error |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| button |  | callButton | edd-btn edd-btn-primary | data-type=submit |  |
| div |  |  | d-flex align-items-center justify-content-center |  |  |
| a |  |  | body-text |  |  |

#### c/forgotPasswordSecurityQuestion element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="scpforgotpassword" |
| div |  |  | container-fluid main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| c-message |  |  |  | on=submit | header=t.label.ForgotPwdSessionHeader, body=t.label.ForgotPwdSessionBody, name=t.label.BacktoLogin, type="primary", label=t.label.BacktoLogin |
| c-message |  |  |  |  | header=t.label.LockOutHeader, body=t.label.LockOutSubtitle |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.label.FailedAnswerHeader, body=t.label.FailedAnswerMsg |
| p |  |  | help-text edd-mr-bottom |  |  |
| div |  |  | edd-form-information |  |  |
| p |  |  | help-text req-text edd-mr-bottom |  |  |
| span |  |  | edd-required |  |  |
| div |  |  | edd-form-information |  |  |
| b |  |  |  |  |  |
| p |  |  | body-text edd-mr-bottom pt-2 |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| label |  |  |  | for=answerInput-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | answerInput-{n} (LWC gid) | "answer" |  | aria-describedby=answerError-{n} (LWC gid), type="text", data-comp="text-input" | value="" |
| p | answerError-{n} (LWC gid) |  | edd-alert-texts text-danger d-flex d-none |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| c-migrated-user-with-no-entitlements |  |  |  |  |  |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom intro-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.label.Unable_to_reset_password_message |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/forgotPasswordVerification element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  |  | pageName="scpforgotpassword" |
| div |  |  | container-fluid main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| c-message |  |  |  | on=submit | header=o.label.Forgot_Password_Email_Expired_Header, body=o.label.Forgot_Password_Email_Expired_Message, name=o.label.Back_To_Login, type="primary", label=o.label.Back_To_Login |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| c-migrated-user-with-no-entitlements |  |  |  |  |  |
| c-global-footer |  |  |  |  |  |

#### c/globalFooter element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| c-modal-popup |  |  |  | on=closemodal | navigate=e.navigate, content=e.label.leaving_Popup_Body, modalSize="small" |
| footer |  |  |  |  |  |
| div |  |  | top-footer p-3 |  |  |
| div |  |  | container |  |  |
| div |  |  | row |  |  |
| div |  |  | d-flex desktop justify-content-between align-items-center |  |  |
| ul |  |  | px-0 help-links mb-0 text-sm-center d-none d-sm-none d-md-inline |  |  |
| ul |  |  | social-icons mb-0 d-none |  |  |
| span |  |  | ca-gov-icon-facebook | aria-hidden=true |  |
| span |  |  | visually-hidden |  |  |
| span |  |  | ca-gov-icon-twitter | aria-hidden=true |  |
| span |  |  | visually-hidden |  |  |
| span |  |  | ca-gov-icon-linkedin | aria-hidden=true |  |
| span |  |  | visually-hidden |  |  |
| span |  |  | ca-gov-icon-instagram | aria-hidden=true |  |
| span |  |  | visually-hidden |  |  |
| span |  |  | ca-gov-icon-youtube | aria-hidden=true |  |
| span |  |  | visually-hidden |  |  |
| div |  |  | mobile-help-links d-md-none d-lg-none |  |  |
| p |  |  | text-center mb-2 |  |  |
| ul |  |  | help-links mb-0 text-sm-center |  |  |
| li |  |  | d-inline-block |  |  |
| li |  |  | d-inline-block |  |  |
| li |  |  | d-inline-block |  |  |
| div |  |  | bottom-footer p-3 |  |  |
| div |  |  | container |  |  |

#### c/globalHeader element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| header |  |  |  | role="banner" |  |
| c-scp-timer |  |  |  |  | count=a.counter, pageName=a.pageName |
| c-alert-banner |  |  |  |  |  |
| c-utility-header |  |  |  |  |  |
| c-navigation |  |  |  |  | navbar=a.navbar, languageChosen=a.defaultLanguage |

#### c/globalStyles element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|

#### c/inputEmail element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | form-group |  |  |
| label |  |  |  | for=i |  |
| span |  |  | required-label |  |  |
| input | i | a.name | form-control edd-input | type=email, autocomplete=off, aria-describedby=emailError-{n} (LWC gid), placeholder=a.placeholder, maxlength=a.maxLength |  |
| p | emailError-{n} (LWC gid) |  |  |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| span |  |  | errorColor |  |  |
| span |  |  | errorColor |  |  |
| span |  |  | errorColor |  |  |
| strong |  |  | errorColor lh-sm |  |  |
| span |  |  | errorColor |  |  |
| strong |  |  | errorColor lh-sm |  |  |

#### c/inputPassword element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | form-group |  |  |
| label |  |  |  | for=i |  |
| span |  |  | required-label |  |  |
| div |  |  | input-group |  |  |
| input | i | s.name | form-control password-field | type=password, aria-describedby=passwordError-{n} (LWC gid), placeholder=s.placeholder, maxlength=s.maxlength |  |
| span |  |  | input-group-text edd-password-toggle set-visibility | tabindex=0, role=button |  |
| i |  |  | ca-gov-icon-eye set-icon |  |  |
| div |  |  | pwd-req-set |  |  |
| p |  |  | toAddCss d-flex | data-id="length" |  |
| i |  |  | {dynamic:s.lengthIconClass} | role=img, tabindex=-1, aria-label=s.lengthIconAria |  |
| lightning-formatted-rich-text |  |  |  |  | value=s.minLengthCriteriaText |
| p |  |  | toAddCss d-flex | data-id=letter |  |
| i |  |  | {dynamic:s.letterIconClass} | role=img, tabindex=-1, aria-label=s.letterIconAria |  |
| p |  |  | toAddCss d-flex | data-id=number |  |
| i |  |  | {dynamic:s.numberIconClass} | role=img, tabindex=-1, aria-label=s.numberIconAria |  |
| p |  |  | toAddCss d-flex | data-id=sym |  |
| i |  |  | {dynamic:s.symbolIconClass} | role=img, tabindex=-1, aria-label=s.symbolIconAria |  |
| p | passwordError-{n} (LWC gid) |  |  |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |

#### c/message element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| h1 |  |  | comp-header | data-id=skip-content |  |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.body |
| a |  |  | body-text |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-button |  |  |  | on=click | type=t.btnType, name=t.btnName, icon=t.btnIcon, label=t.btnLabel |
| a |  |  | body-text |  |  |

#### c/mfaChallenge element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="scpmfachallenge" |
| div |  |  | container-fluid main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| c-mfa-challenge-factor-type |  |  |  | on=factortype | showSpinner=t.showSpinner, decodedEmail=t.decodedEmail, userId=t.userId, languageChosen=t.languageChosen |
| c-mfa-factor-challenge |  |  |  | on=sendnewcode | statetoken=t.stateToken, passcodescreen=t.passcodescreen, factor=t.factor, factorid=t.factorid, expire=t.expire, invalid=t.invalid, decodedEmail=t.decodedEmail, factorChallengeDetail=t.factorChallengeDetail, hashEmail=t.hashingEmail, isModalActive=t.isModalActive |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/mfaChallengeFactorType element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | intro-text edd-mr-bottom |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | intro-text edd-mr-bottom |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | intro-text edd-mr-bottom |  |  |
| div |  |  | edd-form-information |  |  |
| button |  |  | edd-btn edd-mr-bottom edd-btn-primary |  |  |
| div |  |  | d-flex align-items-center justify-content-center |  |  |
| i |  |  | ca-gov-icon-phone edd-icon edd-icon |  |  |
| button |  |  | edd-btn edd-mr-bottom edd-btn-primary |  |  |
| div |  |  | d-flex align-items-center justify-content-center |  |  |
| i |  |  | ca-gov-icon-email edd-icon |  |  |
| button |  |  | edd-btn edd-mr-bottom edd-btn-primary |  |  |
| div |  |  | d-flex align-items-center justify-content-center |  |  |
| i |  |  | ca-gov-icon-chat edd-icon |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| a |  |  | body-text |  |  |

#### c/mfaFactorChallenge element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| c-passcode |  |  |  | on=resendnewcode,factordetails | stateToken=t.statetoken, factorId=t.factorid, factorType=t.factor, title=t.label.Enter_code_received_note, showPlainBodyMsg=!0, bodyMsg=t.factorPassCodeNote, label=t.label.Verification_Code, id=l, btnName=t.buttonText, btnLabel=t.buttonText, btnType="primary", anchorLabel=t.label.Verify_page_link_Didnt_Didnt_get_the_call, anchorContent=t.label.Send_another_voice_call_link_note, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=resendnewcode,factordetails | stateToken=t.statetoken, factorId=t.factorid, factorType=t.factor, title=t.label.Enter_code_received_note, showPlainBodyMsg=!0, bodyMsg=t.factorPassCodeNote, label=t.label.Verification_Code, id=l, btnName=t.buttonText, btnLabel=t.buttonText, btnType="primary", anchorLabel=t.label.Authentication_Email_Factor_Question, appendtxt=t.label.Authentication_Factor_Resend_Code_Email_Text, anchorContentTwo=t.label.Authentication_Factor_Resend_Code_Email, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=resendnewcode,factordetails | stateToken=t.statetoken, factorId=t.factorid, factorType=t.factor, title=t.label.Enter_code_received_note, showPlainBodyMsg=!0, bodyMsg=t.factorPassCodeNote, label=t.label.Verification_Code, id=l, btnName=t.buttonText, btnLabel=t.buttonText, btnType="primary", anchorLabel=t.label.Authentication_Text_Factor_Question, anchorContent=t.label.Resend_a_new_code_message, isModalActive=t.isModalActive |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | intro-text edd-mr-bottom |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | form-element |  |  |
| button |  |  | edd-btn edd-btn-primary |  |  |
| c-passcode |  |  |  | on=resendnewcode,factordetails | stateToken=t.statetoken, factorId=t.factorid, factorType=t.factor, title=t.label.Enter_code_received_note, showPlainBodyMsg=!0, bodyMsg=t.factorPassCodeNote, label=t.label.Verification_Code, btnName=t.buttonText, btnLabel=t.buttonText, btnType="primary", id=l, anchorLabel=t.label.Verify_page_link_Didnt_Didnt_get_the_call, anchorContent=t.label.Send_another_voice_call_link_note, showCard=!0, cardType="error", failedHeader=t.label.Verify_your_Identity_Error_Header, failedMsg=t.label.Verify_your_Identity_Error_Note, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=resendnewcode,factordetails | stateToken=t.statetoken, factorId=t.factorid, factorType=t.factor, title=t.label.Enter_code_received_note, showPlainBodyMsg=!0, bodyMsg=t.factorPassCodeNote, label=t.label.Verification_Code, btnName=t.buttonText, btnLabel=t.buttonText, btnType="primary", id=l, anchorLabel=t.label.Authentication_Email_Factor_Question, appendtxt=t.label.Authentication_Factor_Resend_Code_Email_Text, anchorContentTwo=t.label.Authentication_Factor_Resend_Code_Email, showCard=!0, cardType="error", failedHeader=t.label.Verify_your_Identity_Error_Header, failedMsg=t.label.Verify_your_Identity_Error_Note_Email, isModalActive=t.isModalActive |
| c-passcode |  |  |  | on=resendnewcode,factordetails | stateToken=t.statetoken, factorId=t.factorid, factorType=t.factor, title=t.label.Enter_code_received_note, showPlainBodyMsg=!0, bodyMsg=t.factorPassCodeNote, label=t.label.Verification_Code, btnName=t.buttonText, btnLabel=t.buttonText, btnType="primary", id=l, anchorLabel=t.label.Authentication_Text_Factor_Question, anchorContent=t.label.Resend_a_new_code_message, showCard=!0, cardType="error", failedHeader=t.label.Verify_your_Identity_Error_Header, failedMsg=t.label.Verify_your_Identity_Error_Note, isModalActive=t.isModalActive |
| c-app-modal |  |  |  | data-id="childModal" | headerName=t.modalHeader, modalSize="small" |
| div | modal-content-id-1-{n} (LWC gid) |  | slds-modal__content slds-p-around_small |  |  |
| div |  |  | body-text |  |  |
| div |  |  | slds-text-align--right |  |  |
| button |  |  | edd-btn edd-btn-primary slds-p-around_xx-small | data-id=closeButton |  |
| c-app-modal |  |  |  | data-id="childModalResentAgain" | headerName=t.modalHeaderResentAgain, modalSize="small" |
| div | modal-content-id-2-{n} (LWC gid) |  | slds-modal__content slds-p-around_small |  |  |
| div |  |  | body-text |  |  |
| div |  |  | slds-text-align--right |  |  |
| button |  |  | edd-btn edd-btn-primary slds-p-around_xx-small | data-id=closeButton |  |

#### c/migratedUserEntitlements element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="validate-password-recovery" |
| div |  |  | container-fluid main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| c-benefits-app-entitlement |  |  |  | on=selectapp | assignedApps=t.assignedApps |
| c-sdi-employer |  |  |  | on=validatesdiemployer | showError=t.showError, cardType=t.cardType, errorHeader=t.errorHeader, errorMessage=t.errorMessage, languageChosen=t.languageChosen, isModalActive=t.isModalActive |
| c-sdi-claimant |  |  |  | on=validatesdiclaimant | showError=t.showError, cardType=t.cardType, errorHeader=t.errorHeader, errorMessage=t.errorMessage, languageChosen=t.languageChosen, encodedEmail=t.encodedEmail, isModalActive=t.isModalActive |
| c-sdivp-provider |  |  |  | on=validatesdivpprovider | showError=t.showError, cardType=t.cardType, errorHeader=t.errorHeader, errorMessage=t.errorMessage, languageChosen=t.languageChosen, isModalActive=t.isModalActive |
| c-sdi-medical-provider-rep |  |  |  | on=validatesdimedicalproviderrep | showError=t.showError, cardType=t.cardType, errorHeader=t.errorHeader, errorMessage=t.errorMessage, languageChosen=t.languageChosen, isModalActive=t.isModalActive |
| c-sdi-medical-provider |  |  |  | on=validatesdimedicalprovider | showError=t.showError, cardType=t.cardType, errorHeader=t.errorHeader, errorMessage=t.errorMessage, languageChosen=t.languageChosen, isModalActive=t.isModalActive |
| c-ui-claimant |  |  |  | on=validateuiclaimant | showError=t.showError, cardType=t.cardType, errorHeader=t.errorHeader, errorMessage=t.errorMessage, languageChosen=t.languageChosen, encodedEmail=t.encodedEmail, isModalActive=t.isModalActive |
| c-bos-payee |  |  |  | on=validatebospayee | showError=t.showError, cardType=t.cardType, errorHeader=t.errorHeader, errorMessage=t.errorMessage, languageChosen=t.languageChosen, encodedEmail=t.encodedEmail, isModalActive=t.isModalActive |
| c-migrated-user-with-no-entitlements |  |  |  |  |  |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/migratedUserWithNoEntitlements element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom intro-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.label.No_Entitlement_Message |

#### c/modalPopup element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | slds-is-absolute |  |  |
| section |  |  | {dynamic:t.wrapperStyle} | role="dialog", tabindex="-1", aria-modal="true", aria-labelledby=modalHeader-{n} (LWC gid), aria-describedby=modalBody-{n} (LWC gid), data-id="modalWrapper" |  |
| div |  |  | slds-modal-container-margin slds-modal__container slds-clearfix |  |  |
| header |  |  | {dynamic:t.headerStyle} |  |  |
| button |  |  |  | title="Close", on=click |  |
| lightning-icon |  |  |  |  | iconName="utility:close", size="small" |
| span |  |  | slds-assistive-text |  |  |
| h2 | modalHeader-{n} (LWC gid) |  | slds-left-alignment slds-modal__title slds-hyphenate slds-float_left | tabindex=-1 |  |
| div | modalBody-{n} (LWC gid) |  | slds-modal__content slds-p-around_medium | tabindex=-1 |  |
| div |  |  | slds-modal__footer modal-btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary | tabindex=-1 |  |
| button |  |  | edd-btn edd-btn-primary | tabindex=-1 |  |
| div |  |  | slds-backdrop slds-backdrop_open |  |  |

#### c/navigation element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| nav |  |  | navbar navbar-expand-lg navbar-light bg-light gold-bar |  |  |
| div |  |  | container |  |  |
| a |  |  | navbar-brand |  |  |
| img |  |  | d-none d-lg-block d-md-block | alt=EDD Employment Development Department State of California Home, src=a.logo_large |  |
| img |  |  | d-block d-lg-none d-md-none | alt=EDD Employment Development Department State of California Home, src=a.logo_small |  |
| button |  |  | navbar-toggler nav-icon3 | type=button, data-bs-toggle=collapse, data-bs-target=#navbarNavDropdown, aria-expanded=false, aria-label=Toggle navigation, aria-controls=navbarNavDropdown-{n} (LWC gid) |  |
| span |  |  | navbar-toggler-icon open |  |  |
| div | navbarNavDropdown-{n} (LWC gid) |  | navbar-collapse hideMenu |  |  |
| ul |  |  | navbar-nav |  |  |
| li |  |  | nav-item |  |  |
| a |  |  | nav-link d-lg-grid text-lg-center active home-icon | aria-current=page |  |
| span |  |  | ca-gov-icon-home nav-icon home-icon | aria-hidden=true |  |
| li |  |  | nav-item |  |  |
| a |  |  | nav-link d-lg-grid text-lg-center profile-icon |  |  |
| span |  |  | ca-gov-icon-person nav-icon profile-icon | aria-hidden=true |  |
| li |  |  | nav-item |  |  |
| a |  |  | nav-link d-lg-grid text-lg-center logout-icon |  |  |
| span |  |  | ca-gov-icon-arrow-fill-left nav-icon logout-icon | aria-hidden=true |  |
| c-modal-popup |  |  |  | on=closemodal | navigate=a.navigate, content=a.label.leaving_Popup_Body, modalSize="small" |

#### c/passcode element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.failedHeader, body=t.failedMsg, enableAutoScroll=!0 |
| p |  |  | edd-mr-bottom intro-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.bodyMsg |
| p |  |  | intro-text edd-mr-bottom |  |  |
| b |  |  |  |  |  |
| div |  |  | req-text edd-mr-bottom |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-group edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=passcodeInput-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | passcodeInput-{n} (LWC gid) | t.label | form-control edd-input validate | aria-describedby=passcodeError-{n} (LWC gid) |  |
| p | passcodeError-{n} (LWC gid) |  | edd-alert-text text-danger d-none d-flex verificationcode-error |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| button |  | t.btnName | edd-btn edd-btn-primary | data-type=submit |  |
| div |  |  | edd-mr-bottom body-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.anchorLabel |
| a |  |  | body-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.appendtxt |
| a |  |  | body-text |  |  |

#### c/registration element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="scpregistration" |
| c-modal-popup |  |  |  | on=closemodal | navigate=a.navigate, content=a.content, modalSize="small" |
| div |  |  | container-fluid white-background main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| strong | strongDemo-{n} (LWC gid) |  |  |  |  |
| h1 |  |  | edd-mr-bottom-header comp-header | data-id=skip-content |  |
| p |  |  | intro-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=a.successMessageWithEmail, disableLinkify=!0 |
| a |  |  | intro-text |  |  |
| div |  |  | pt-30 |  |  |
| c-button |  |  |  | on=click | type="primary", name="btn1", label=a.label.successCardButton |
| h1 |  |  | edd-mr-bottom-header comp-header | data-id=skip-content |  |
| p |  |  | intro-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=a.messages.failureMessage |
| div |  |  | pt-30 |  |  |
| c-button |  |  |  | on=click | type="primary", name="btn1", label=a.label.failureCardButton |
| div |  |  | edd-mr-top-bottom | data-id="systemMaintCard" |  |
| c-card |  |  |  |  | type=a.cardType, header=a.label.myEDDMaintenance, body=a.label.myEDDMaintenance_Content |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | edd-mr-bottom intro-text |  |  |
| p |  |  | edd-mr-bottom |  |  |
| span |  |  | edd-required fw-bold |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-email |  |  |  | data-comp="email-input", on=change | name="email", label=a.label.email, id=email-input-{n} (LWC gid), placeholder="", required=a.requiredField, alertText=a.emailAlertText, languageSelected=a.languageSpanish, maxLength=a.maxLength |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-email |  |  |  | data-comp="confirm-email-input", on=change | name="confirm-email", label=a.label.confirmEmail, exclude=!0, id=confirm-email-input-{n} (LWC gid), placeholder="", required=a.requiredField, maxLength=a.maxLength |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-password |  |  |  | data-comp="password-input", on=change | name="password", label=a.label.password, id=password-input-{n} (LWC gid), placeholder="", validateSet=a.passwordTrue, required=a.requiredField, userEmail=a.userEmail |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-password |  |  |  | data-comp="confirm-password-input", on=change | name="confirm-password", label=a.label.confirmPassword, exclude=!0, id=confirm-password-input-{n} (LWC gid), placeholder="", validateSet=a.passwordFalse, required=a.requiredField |
| div |  |  | form-element edd-mr-bottom |  |  |
| div |  |  | form-group |  |  |
| div |  |  | form-element edd-mr-bottom selectQuestion-combo |  |  |
| c-enhanced-dropdown |  |  |  | on=dropdownchange | showFieldInstFlag="true", fieldInstruction=a.label.Registration_Written_Language_Instruction, selectedValue=a.selectedLanguage, selectedLabel=a.selectedLanguageLabel, fieldName=a.label.languagePreference, options=a.supportedLanguage |
| div |  |  | form-element edd-mr-bottom |  |  |
| div |  |  | d-flex |  |  |
| span |  |  | required-label |  |  |
| div |  |  | edd-checkbox |  |  |
| input | flexCheckDefault-{n} (LWC gid) |  |  | type="checkbox", required="", autocomplete="off", aria-label=a.checkboxAriaLabel, aria-describedby=checkBoxError-{n} (LWC gid), on=change,keydown | checked=a.termsAndConditions |
| label |  |  | edd-checkbox__label body-text | for=flexCheckDefault-{n} (LWC gid) |  |
| p | checkBoxError-{n} (LWC gid) |  | edd-alert-text text-danger alert-margin d-none d-flex terms-conditions |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |
| section |  |  | slds-modal slds-fade-in-open | role=dialog, tabindex=-1, aria-modal=true, aria-labelledby=modal-heading-01-{n} (LWC gid) |  |
| div |  |  | slds-modal__container modal_container_loader |  |  |
| div |  |  | slds-modal__content slds-p-around_medium |  |  |
| div |  |  | demo-only | style=height: 6rem; position: relative; |  |
| div |  |  | slds-spinner_container |  |  |
| div |  |  | slds-spinner slds-spinner_medium slds-spinner_brand | role=status |  |
| span |  |  | slds-assistive-text |  |  |
| div |  |  | slds-spinner__dot-a |  |  |
| div |  |  | slds-spinner__dot-b |  |  |
| div |  |  | slds-backdrop slds-backdrop_open | role=presentation |  |
| c-app-modal |  |  |  | data-id="childModal" | headerName=a.modalHeader, modalSize="small" |
| div | modal-content-id-1-{n} (LWC gid) |  | slds-modal__content slds-p-around_medium |  |  |
| div |  |  | body-text |  |  |
| div |  |  | slds-text-align--center slds-clearfix |  |  |
| button |  |  | edd-btn edd-btn-primary slds-p-around_xx-small slds-float_right | data-id=closeButton |  |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/registrationVerification element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| section |  |  | slds-modal slds-fade-in-open | role=dialog, tabindex=-1, aria-modal=true, aria-labelledby=modal-heading-01-{n} (LWC gid) |  |
| div |  |  | slds-modal__container modal_container_loader |  |  |
| div |  |  | slds-modal__content slds-p-around_medium |  |  |
| div |  |  | demo-only | style=height: 6rem; position: relative; |  |
| div |  |  | slds-spinner_container |  |  |
| div |  |  | slds-spinner slds-spinner_medium slds-spinner_brand | role=status |  |
| span |  |  | slds-assistive-text |  |  |
| div |  |  | slds-spinner__dot-a |  |  |
| div |  |  | slds-spinner__dot-b |  |  |
| div |  |  | slds-backdrop slds-backdrop_open | role=presentation |  |

#### c/resetPassword element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="resetpassword" |
| div |  |  | container-fluid main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | edd-required fw-bold |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-password |  |  |  | data-comp="password-input", on=change | name="new-password", label=s.label.Reset_New_Password, showIcon=s.showIcon, id=password-input-{n} (LWC gid), placeholder="", validateSet=s.passwordTrue, required=s.requiredField, focus=!0 |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-password |  |  |  | data-comp="confirm-password-input", on=change | name="confirm-new-password", label=s.label.Reset_Confirm_New_Password, id=confirm-password-input-{n} (LWC gid), placeholder="", validateSet=s.passwordFalse, required=s.requiredField |
| div |  |  | form-element edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |
| c-message |  |  |  | on=submit | header=s.label.Reset_Password_Success_Header_Message, body=s.label.Reset_Password_Success_Body_Message, name=s.label.Back_To_Login, type="primary", label=s.label.Back_To_Login |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/scpForgotPassword element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="scpforgotpassword" |
| div |  |  | container-fluid white-background main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | help-text edd-mr-bottom intro-text |  |  |
| div |  |  | req-text edd-mr-bottom |  |  |
| span |  |  | required-label |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-email |  |  |  | data-comp="email-input", on=change | name="email", label=a.label.Email, placeholder="", alertText=a.emailAlertText, required=a.booleanTrue, id=email-input-{n} (LWC gid), maxLength=a.maxLength, exclude=!0 |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |
| div |  |  | language-link-div edd-mr-bottom |  |  |
| a |  |  | language-link fw-bold edd-mr-bottom |  |  |
| div |  |  | edd-mr-bottom |  |  |
| h1 |  |  | comp-header | data-id=skip-content |  |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | help-text overflow-wrap-text |  |  |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | help-text |  |  |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | help-text |  |  |
| b |  |  |  |  |  |
| p |  |  | help-text edd-mr-bottom |  |  |
| p |  |  | edd-mr-bottom |  |  |
| p |  |  | help-text edd-mr-bottom |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=a.label.Forgot_Password_Check_Spam_Folder_Note, disableLinkify=!0 |
| a |  |  | resendLink ft-inherit body-text |  |  |
| c-app-modal |  |  |  | data-id="childModal" | headerName=a.modalHeader, modalSize="small" |
| div | modal-content-id-1-{n} (LWC gid) |  | slds-modal__content slds-p-around_medium |  |  |
| div |  |  | body-text |  |  |
| div |  |  | slds-text-align--right |  |  |
| button |  |  | edd-btn edd-btn-primary slds-p-around_xx-small | data-id=closeButton |  |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/scpLogin element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | slds-assistive-text | aria-live=assertive, role=status, data-id=srAnnouncer |  |
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal |  |
| div |  |  | {dynamic:t.loginBgClass} |  |  |
| div |  |  | container |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 col-content left-section d-none d-lg-block |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | login-image-container |  |  |
| img |  |  | loginleftimg | alt=None, src=t.loginleftimg |  |
| img |  |  | swoosh | alt=None, src=t.whiteSwoosh |  |
| div |  |  | login-text-overlay |  |  |
| div |  |  | message-container |  |  |
| div |  |  | welcome-message-container |  |  |
| h1 |  |  | comp-header | data-id=skip-content |  |
| div |  |  | body-message-container |  |  |
| p |  |  | help-text edd-mr-bottom white-font |  |  |
| div |  |  | col col-lg-6 col-sm-12 col-md-12 col-content right-section |  |  |
| h1 |  |  | comp-header d-lg-none d-md-block d-sm-block | data-id=skip-content |  |
| p |  |  | help-text edd-mr-bottom d-lg-none d-md-block d-none |  |  |
| h2 |  |  | login-title d-lg-block d-md-block d-none |  |  |
| div |  |  | edd-form-information error-info-desktop |  |  |
| div |  |  | edd-mr-top-bottom | data-id="errorCard" |  |
| c-card |  |  |  |  | type=t.cardType, header=t.label.Login_Failed_Header, body=t.label.Invalid_Login_Error_Note |
| div |  |  | edd-mr-top-bottom | data-id="successCard" |  |
| c-card |  |  |  |  | type=t.cardType, header=t.label.successHeader, body=t.label.successMsg |
| div |  |  | edd-mr-top-bottom | data-id="alreadyRegCard" |  |
| c-card |  |  |  |  | type=t.cardType, header=t.label.alreadyRegHeader, body=t.label.alreadyRegMsg |
| div |  |  | edd-mr-top-bottom | data-id="systemMaintCard" |  |
| c-card |  |  |  |  | type=t.cardType, header=t.label.myEDDMaintenance, body=t.label.myEDDMaintenance_Content |
| p |  |  | help-text edd-mr-bottom d-md-none |  |  |
| h2 |  |  | login-title d-md-none |  |  |
| div |  |  | edd-form |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-email |  |  |  | data-comp="email-input", on=change | name="email", label=t.label.Email, id=email-input-{n} (LWC gid), placeholder="", alertText=t.emailAlertText, required=t.booleanFalse, exclude=!0 |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-password |  |  |  | data-comp="password-input", on=change | name="Login password", label=t.label.Password, id=password-input-{n} (LWC gid), placeholder="", validateSet=t.booleanFalse, required=t.booleanFalse, exclude=!0 |
| a |  |  | language-link forget-pwd |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |
| p |  |  | text-size |  |  |
| div |  |  | form-element |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| div |  |  | illustration-height |  |  |
| div |  |  | col col-lg-5 offset-lg-1 |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom language-link-div |  |  |
| a |  |  | language-link fw-bold |  |  |
| h1 |  |  | edd-mr-bottom error-or-email-expired comp-header | tabindex=0 |  |
| p |  |  | edd-mr-bottom intro-text |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.label.registration_failure_card |
| c-card |  |  |  |  | type=t.cardTypeExp, header=t.label.expiredHeader, body=t.cardMessageExp |
| div |  |  | edd-mr-bottom language-link-div |  |  |
| a |  |  | language-link fw-bold |  |  |
| h1 |  |  | edd-mr-bottom error-or-email-expired comp-header | tabindex=0 |  |
| p |  |  | edd-mr-bottom intro-text |  |  |
| div |  |  | form-element |  |  |
| button |  |  | edd-btn edd-btn-primary |  |  |
| div |  |  | mobile-image-container d-block d-md-block d-lg-none |  |  |
| img |  |  | loginleftimg-sm d-block d-md-block d-lg-none | alt=None, src=t.loginleftimg |  |
| img |  |  | swoosh-sm d-block d-md-block d-lg-none | alt=None, src=t.whiteSwoosh |  |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/scpPasswordExpired element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | pageName="scppasswordexpired" |
| div |  |  | container-fluid white-background main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | help-text edd-mr-bottom |  |  |
| div |  |  | req-text |  |  |
| span |  |  | required-label |  |  |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-password |  |  |  | data-comp="password-input", on=change | name="new-password", label=s.label.New_Password, id=password-input-{n} (LWC gid), placeholder="", validateSet=s.passwordTrue, required=s.requiredField, userEmail=s.userEmail |
| div |  |  | form-element edd-mr-bottom |  |  |
| c-input-password |  |  |  | data-comp="confirm-password-input", on=change | name="confirm-new-password", label=s.label.Confirm_New_Password, exclude=!0, id=confirm-password-input-{n} (LWC gid), placeholder="", validateSet=s.passwordFalse, required=s.requiredField |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/scpSessionTimeout element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  |  |  |
| div |  |  | container-fluid white-background main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | help-text edd-mr-bottom |  |  |
| lightning-formatted-rich-text |  |  |  |  | value=t.label.Session_Timeout_Content |
| div |  |  | edd-mr-bottom |  |  |
| button |  |  | edd-btn edd-btn-primary |  |  |
| c-global-footer |  |  |  |  |  |

#### c/scpTimer element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|

#### c/sdiClaimant element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.errorHeader, body=t.errorMessage, enableAutoScroll=!0 |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| div |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=ssn-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | ssn-{n} (LWC gid) | "ssn" |  | type="text", data-comp="ssn", data-id="ssn", variant="label-hidden", aria-describedby=ssnAlert-{n} (LWC gid), on=input | value=t.userDetails.ssn |
| p | ssnAlert-{n} (LWC gid) |  | edd-alert-textssn text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=driverLicense-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | driverLicense-{n} (LWC gid) | "driverLicense" |  | type="text", data-comp="driverLicense", data-id="driverLicense", variant="label-hidden", aria-describedby=dlAlert-{n} (LWC gid), on=input | value=t.userDetails.driverLicense |
| p | dlAlert-{n} (LWC gid) |  | edd-alert-textdl text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-date-picker |  |  |  | data-id="dob", on=change | label=t.label.Date_of_Birth_Field_Label, showIcon=!0, required=!0, name="dob", id=dob-{n} (LWC gid) |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |

#### c/sdiEmployer element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.errorHeader, body=t.errorMessage, enableAutoScroll=!0 |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| div |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=employerAccountNumber-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | employerAccountNumber-{n} (LWC gid) | "employerAccountNumber" |  | type="text", data-comp="employerAccountNumber", data-id="employerAccountNumber", variant="label-hidden", aria-describedby=eanAlert-{n} (LWC gid), on=input | value=t.userDetails.employerAccountNumber |
| p | eanAlert-{n} (LWC gid) |  | edd-alert-text text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=zipCode-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | zipCode-{n} (LWC gid) | "zipCode" |  | type="text", data-comp="zipCode", data-id="zipCode", variant="label-hidden", aria-describedby=zipCodeAlert-{n} (LWC gid), on=input | value=t.userDetails.zipCode |
| p | zipCodeAlert-{n} (LWC gid) |  | edd-alert-textzip text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |

#### c/sdiMedicalProvider element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.errorHeader, body=t.errorMessage, enableAutoScroll=!0 |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| div |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=medicalLicenseNumber-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | medicalLicenseNumber-{n} (LWC gid) | "medicalLicenseNumber" |  | type="text", data-comp="medicalLicenseNumber", data-id="medicalLicenseNumber", variant="label-hidden", aria-describedby=medLicenseNumAlert-{n} (LWC gid), on=input | value=t.userDetails.medicalLicenseNumber |
| p | medLicenseNumAlert-{n} (LWC gid) |  | edd-alert-textPlanNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=ssn-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | ssn-{n} (LWC gid) | "ssn" |  | type="text", data-comp="ssn", data-id="ssn", variant="label-hidden", aria-describedby=ssnAlert-{n} (LWC gid), on=input | value=t.userDetails.ssn |
| p | ssnAlert-{n} (LWC gid) |  | edd-alert-textPlanNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-date-picker |  |  |  | data-id="dob", on=change | label=t.label.Date_of_Birth_Field_Label, showIcon=!0, required=!0, name="dob", id=dob-{n} (LWC gid) |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |

#### c/sdiMedicalProviderRep element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.errorHeader, body=t.errorMessage, enableAutoScroll=!0 |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| div |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=medicalLicenseNumber-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | medicalLicenseNumber-{n} (LWC gid) | "medicalLicenseNumber" |  | type="text", data-comp="medicalLicenseNumber", data-id="medicalLicenseNumber", variant="label-hidden", aria-describedby=medLicenseNumAlert-{n} (LWC gid), on=input | value=t.userDetails.medicalLicenseNumber |
| p | medLicenseNumAlert-{n} (LWC gid) |  | edd-alert-textPlanNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=ssn-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | ssn-{n} (LWC gid) | "ssn" |  | type="text", data-comp="ssn", data-id="ssn", variant="label-hidden", aria-describedby=ssnAlert-{n} (LWC gid), on=input | value=t.userDetails.ssn |
| p | ssnAlert-{n} (LWC gid) |  | edd-alert-textPlanNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-date-picker |  |  |  | data-id="dob", on=change | label=t.label.Date_of_Birth_Field_Label, showIcon=!0, required=!0, name="dob", id=dob-{n} (LWC gid) |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |

#### c/sdivpProvider element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.errorHeader, body=t.errorMessage, enableAutoScroll=!0 |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| div |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=vpPlanNumber-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | vpPlanNumber-{n} (LWC gid) | "vpPlanNumber" |  | type="text", data-comp="vpPlanNumber", data-id="vpPlanNumber", variant="label-hidden", aria-describedby=vpPlanNumAlert-{n} (LWC gid), on=input | value=t.userDetails.vpPlanNumber |
| p | vpPlanNumAlert-{n} (LWC gid) |  | edd-alert-textvpPlanNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=employerAccountNumber-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | employerAccountNumber-{n} (LWC gid) | "employerAccountNumber" |  | type="text", data-comp="employerAccountNumber", data-id="employerAccountNumber", variant="label-hidden", aria-describedby=eanAlert-{n} (LWC gid), on=input | value=t.userDetails.employerAccountNumber |
| p | eanAlert-{n} (LWC gid) |  | edd-alert-textemployerAccountNumber text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |

#### c/securityQuestion element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  | on=trackmodal | navbar=t.securityQuestionUpdate, pageName="securityquestion" |
| div |  |  | container-fluid main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | container |  |  |
| lightning-spinner |  |  | absolute-full |  | variant="brand", alternativeText="Loading...", size="medium" |
| c-message |  |  |  | on=submit | header=t.label.Security_Question_Success_Header_Message, body=t.label.Security_Question_Success_Message_Body, name=t.label.Security_Question_Continue_Button, type="primary", label=t.label.Security_Question_Continue_Button |
| c-message |  |  |  | on=submit | header=t.label.Security_Question_Error_Message_Header, body=t.label.Security_Question_Error_Message_Body, name=t.label.Security_Question_Error_Button, type="primary", label=t.label.Security_Question_Error_Button |
| div |  |  | edd-form-information |  |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| h1 |  |  | edd-mr-bottom comp-header | data-id=skip-content |  |
| p |  |  | intro-text edd-mr-bottom |  |  |
| p |  |  | req-text edd-mr-bottom |  |  |
| span |  |  | edd-required fw-bold |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| div |  |  | form-group |  |  |
| div |  |  | form-element edd-mr-bottom selectQuestion-combo |  |  |
| c-enhanced-dropdown |  |  |  | data-id="dropdown", on=dropdownchange | selectedValue=t.selectedValue, selectedLabel=t.selectedLabel, errorMsg=t.alertText, errorMsgFlag=t.questionHasError, fieldName=t.label.Security_Question, options=t.showSecQuestionList |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  |  | for=secQuestInput-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | secQuestInput-{n} (LWC gid) | "answer" |  | type="text", data-comp="text-input", aria-describedby=secQuestAlert-{n} (LWC gid), on=input | value=t.answerValue |
| p | secQuestAlert-{n} (LWC gid) |  | edd-alert-texts text-danger d-flex d-none |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| button |  |  | edd-btn edd-btn-primary btn-sm | type=submit |  |
| div |  |  | edd-form-information |  |  |
| c-message |  |  |  |  | header=t.label.authentication_header, body=t.label.authentication_message |
| div |  |  | btn-row edd-mr-bottom w-max-content |  |  |
| c-button |  |  |  | on=buttonclick,click | name=t.authenticationButtonTextName, type=t.authenticationButtonType, label=t.label.authentication_text_Button, icon=t.authenticationButtonTextIcon, setMarginBottom=!0 |
| c-button |  |  |  | on=buttonclick | name=t.authenticationButtonPhoneName, type=t.authenticationButtonType, label=t.label.authentication_phone_button, icon=t.authenticationButtonPhoneIcon |
| a |  |  | body-text |  |  |
| c-global-footer |  |  |  | on=trackmodal |  |

#### c/uiClaimant element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-card |  |  |  |  | type=t.cardType, header=t.errorHeader, body=t.errorMessage, enableAutoScroll=!0 |
| div |  |  | edd-mr-bottom |  |  |
| p |  |  | intro-text |  |  |
| div |  |  | edd-mr-bottom req-text |  |  |
| span |  |  | required-label edd-mr-bottom |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=zipCode-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| p |  |  | sub-intro-text margin-bottom-intro-text |  |  |
| input | zipCode-{n} (LWC gid) | "zipCode" |  | type="text", data-comp="zipCode", data-id="zipCode", variant="label-hidden", aria-describedby=zipCodeAlert-{n} (LWC gid), on=input | value=t.userDetails.zipCode |
| p | zipCodeAlert-{n} (LWC gid) |  | edd-alert-text text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | form-element edd-mr-bottom |  |  |
| label |  |  | form-control-label | for=ssn-{n} (LWC gid) |  |
| span |  |  | required-label |  |  |
| input | ssn-{n} (LWC gid) | "ssn" |  | type="text", data-comp="ssn", data-id="ssn", variant="label-hidden", aria-describedby=ssnAlert-{n} (LWC gid), on=input | value=t.userDetails.ssn |
| p | ssnAlert-{n} (LWC gid) |  | edd-alert-textssn text-danger d-flex pt-1 |  |  |
| span |  |  | ca-gov-icon-warning-circle edd-required pe-2 |  |  |
| div |  |  | edd-mr-bottom |  |  |
| c-date-picker |  |  |  | data-id="dob", on=change | label=t.label.Date_of_Birth_Field_Label, showIcon=!0, required=!0, name="dob", id=dob-{n} (LWC gid) |
| div |  |  | edd-mr-bottom |  |  |
| div |  |  | btn-row |  |  |
| button |  |  | edd-btn edd-btn-secondary |  |  |
| button |  |  | edd-btn edd-btn-primary | type=submit |  |

#### c/unknownError element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| a |  |  | skip-link |  |  |
| c-global-header |  |  |  |  | pageName="unknownError" |
| div |  |  | container-fluid white-background main-content |  |  |
| div |  |  | row justify-content-md-center edd-body |  |  |
| div |  |  | col col-lg-6 center-div |  |  |
| div |  |  | left-div-form |  |  |
| div |  |  | edd-form-information |  |  |
| div |  |  | edd-mr-bottom-header |  |  |
| c-message |  |  |  | on=redirecttooptionscreen,submit | anchorLabel=a.label.Registration_ContactUs, header=a.label.ForgotPassword_Failed, body=a.label.Unknown_Error_Screen_Msg, type="primary", label=a.label.Go_Back, name=a.label.Go_Back |
| c-global-footer |  |  |  |  |  |

#### c/util element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|

#### c/utilityHeader element table (auto-extracted)

| tag | id | name | class | data-* / aria / type / other | component props |
|---|---|---|---|---|---|
| c-modal-popup |  |  |  | on=closemodal | navigate=a.navigate, content=a.label.leaving_Popup_Body, modalSize="small" |
| div |  |  | utility-header |  |  |
| div |  |  | container |  |  |
| div |  |  | row |  |  |
| div |  |  | group flex-row align-items-center |  |  |
| div |  |  | col-lg-7 col-md-10 col-sm-6 social-media-links |  |  |
| div |  |  | header-cagov-logo |  |  |
| span |  |  | sr-only |  |  |
| img |  |  | pos-rel logo-height | alt=None, aria-hidden=true, src=a.caGovLogoGold |  |
| div |  |  | col-lg-5 col-md-2 col-sm-6 text-right |  |  |
| div |  |  | dropdown |  |  |
| a |  | custom | dropdown-toggle body-text | tabindex=0, data-bs-toggle=dropdown, aria-expanded=false, aria-label=a.languageAriaLabel |  |
| i |  |  | ca-gov-icon-globe |  |  |
| i |  |  | ca-gov-icon-caret-down |  |  |
| ul |  |  | dropdown-menu | aria-setsize="-1" |  |
| a |  |  | dropdown-item | data-id=myFocussedLink, tabindex=0, data-code=e.value, data-label=e.label |  |