Feature: FEAT-001 Login
  Reviewers can try the demo sign-in without signing in to a real account.

  @FEAT-001 @FAC-001
  Scenario: Open the demo and use the displayed credentials
    Given I have just opened the login page
    Then the fields labeled Email and Password are empty and marked as required
    And the Sign in button and the demo email and password are visible
    And no sign-in feedback is shown
    When I enter the displayed demo email and password
    Then the characters I typed into Password are masked
    When I select Sign in
    Then I see "Sign-in successful. This was a demo." without leaving the page

  @FEAT-001 @FAC-002
  Scenario: The cover adapts to the available width
    Given I have opened the login page at a viewport width below 40 rem
    Then the cover sits above the form
    When I widen the viewport to 40 rem
    Then the cover sits beside the form
    When I widen the viewport further
    Then the cover still sits beside the form

  @FEAT-001 @FAC-002
  Scenario: Change themes with the keyboard without submitting the form
    Given I have just opened the login page
    Then the page uses the light theme
    And the theme toggle is announced as not pressed with the action "Switch to dark theme"
    When I enter the displayed demo email, leave Password blank and submit the form
    Then I see "Enter your password." below Password
    When I tab through the form controls and back to the theme toggle
    Then the theme toggle, Email, Password and Sign in each have a visible focus indicator while focused
    When I press Space on the theme toggle
    Then the page uses the dark theme
    And the toggle is announced as pressed with the action "Switch to light theme"
    And the displayed demo email remains entered, Password stays blank and its error remains visible
    And no new submission occurs or moves focus away from the toggle
    When I press Enter on the theme toggle
    Then the page uses the light theme again
    And the toggle is announced as not pressed with the action "Switch to dark theme"
    And the displayed demo email remains entered, Password stays blank and its error remains visible
    And no new submission occurs or moves focus away from the toggle

  @FEAT-001 @FAC-002
  Scenario: The complete sign-in result is available to assistive technology
    Given I have entered the displayed demo email and password
    When I submit the form
    Then "Sign-in successful. This was a demo." appears in a status region exposed as atomic to assistive technology

  @FEAT-001 @FAC-003
  Scenario: Sign in with the button
    Given I have entered the displayed demo email and password
    When I select Sign in
    Then I see "Sign-in successful. This was a demo." at the same URL
    And both fields remain editable and Sign in remains enabled

  @FEAT-001 @FAC-003
  Scenario: Sign in by pressing Enter
    Given I have entered the displayed demo email and password
    When I press Enter while focused on Password
    Then I see "Sign-in successful. This was a demo." at the same URL
    And both fields remain editable and Sign in remains enabled

  @FEAT-001 @FAC-004
  Scenario: Reject a different email with the demo password
    Given I have entered a different demo email and the displayed demo password
    When I select Sign in
    Then I see "Incorrect email or password. Check the demo credentials and try again."
    And I see no success message and stay at the same URL

  @FEAT-001 @FAC-004
  Scenario: Reject the demo email with a different password
    Given I have entered the displayed demo email and a different demo password
    When I select Sign in
    Then I see "Incorrect email or password. Check the demo credentials and try again."
    And I see no success message and stay at the same URL

  @FEAT-001 @FAC-005
  Scenario: Require the email when only Email is blank
    Given Email is blank and I have entered the displayed demo password
    When I select Sign in
    Then I see "Enter your email." only below Email
    And Email is marked invalid and its error is associated with it for assistive technology
    And Password has no required error and is not marked invalid
    And keyboard focus moves to Email
    And I see no global result and stay at the same URL

  @FEAT-001 @FAC-005
  Scenario: Require the password when only Password is blank
    Given I have entered the displayed demo email and Password is blank
    When I select Sign in
    Then I see "Enter your password." only below Password
    And Password is marked invalid and its error is associated with it for assistive technology
    And Email has no required error and is not marked invalid
    And keyboard focus moves to Password
    And I see no global result and stay at the same URL

  @FEAT-001 @FAC-005
  Scenario: Require both fields when both are blank
    Given Email and Password are both blank
    When I select Sign in
    Then I see "Enter your email." below Email and "Enter your password." below Password
    And each field is marked invalid and associated only with its own error for assistive technology
    And keyboard focus moves to Email, the first missing field
    And I see no global result and stay at the same URL

  @FEAT-001 @FAC-006
  Scenario: Edit the email after success, retry with a mismatch, then recover
    Given I have signed in successfully with the displayed demo credentials
    When I replace the displayed demo email with a different demo email
    Then the success message disappears before I submit again
    When I select Sign in
    Then I see "Incorrect email or password. Check the demo credentials and try again."
    And the success message stays absent
    When I restore the displayed demo email
    Then the incorrect-credentials message disappears before I submit again
    When I select Sign in
    Then I see "Sign-in successful. This was a demo." again

  @FEAT-001 @FAC-006
  Scenario: Edit the password after success and repair missing fields one at a time
    Given I have signed in successfully with the displayed demo credentials
    When I clear Password
    Then the success message disappears before I submit again
    When I select Sign in
    Then I see "Enter your password." and no global result
    When I clear Email and select Sign in again
    Then I see "Enter your email." below Email and "Enter your password." below Password
    When I enter the displayed demo email without submitting
    Then only the email error and its invalid state disappear
    And the password error remains visible and Password is still marked invalid
    When I enter the displayed demo password without submitting
    Then the password error and its invalid state disappear and there is still no global result
    When I select Sign in
    Then I see "Sign-in successful. This was a demo." again

  @FEAT-001 @FAC-007
  Scenario: Submitting the form does not transmit or persist entered values
    Given the login page and its assets have finished loading with browser autofill off
    And I have recorded the network and storage baseline, distinguishing any gateway sign-in state
    When I enter and submit each of these combinations separately and reload after each result:
      | Email                | Password                |
      | Displayed demo email | Displayed demo password |
      | Different demo email | Displayed demo password |
      | Displayed demo email | Different demo password |
      | Blank                | Displayed demo password |
      | Displayed demo email | Blank                   |
      | Blank                | Blank                   |
    Then no submission triggers a network request
    And no outbound browser request carries a value from the form during entry, submission or reload
    And any preconfigured demo credentials in static files received on reload are not counted as data sent by the browser
    And the app writes no entered values to cookies, local storage, session storage or IndexedDB
    And the app creates no demo session
    And the app restores neither entered values nor feedback after each reload

  @FEAT-001 @FAC-008
  Scenario: An authorized reviewer can load the hosted preview
    Given the hosted review URL and asset paths have been confirmed by the hosting owner
    And a company account is signed in through the gateway and belongs to the approved reviewer group
    When the reviewer opens the hosted login page over HTTPS
    Then the page returns HTML successfully and every referenced asset loads with its appropriate content type
    When the reviewer requests a missing static file
    Then the hosted site responds with 404 rather than the login page
    And the deployed route inventory shows no demo sign-in submission endpoint

  @FEAT-001 @FAC-008
  Scenario: A signed-out visitor cannot load the page or its assets
    Given the hosting owner has confirmed the gateway and any alternate origins
    And the visitor is signed out of company identity
    When the visitor requests the page and its assets through the gateway and at any alternate origin
    Then neither the page nor any asset is served to the visitor

  @FEAT-001 @FAC-008
  Scenario: A signed-in nonmember cannot load the page or its assets
    Given the hosting owner has confirmed the gateway and any alternate origins
    And the visitor is signed in to company identity but does not belong to the approved reviewer group
    When the visitor requests the page and its assets through the gateway and at any alternate origin
    Then neither the page nor any asset is served to the visitor

  @FEAT-001 @FAC-009
  Scenario: Each outcome paints promptly without a submission request
    Given the review test lead has designated the browser version, device and recording setup
    And the login page and its assets have finished loading
    When I make a recording for each of these submissions separately:
      | Email                | Password                | Expected feedback               |
      | Displayed demo email | Displayed demo password | Success message                 |
      | Different demo email | Displayed demo password | Incorrect credentials message   |
      | Displayed demo email | Different demo password | Incorrect credentials message   |
      | Blank                | Displayed demo password | Email required message          |
      | Displayed demo email | Blank                   | Password required message       |
      | Blank                | Blank                   | Both required messages          |
    Then every recording shows at most 200 ms from the submit event to the first paint showing the expected feedback
    And none of the submissions triggers a network request

  @FEAT-001 @FAC-010
  Scenario: Release evidence confirms the walkthrough and behavioral checks before sharing
    Given the product owner has confirmed the demo credentials for the walkthrough
    And the release candidate is being reviewed before internal sharing
    When the review team checks the walkthrough results and verification evidence for that candidate
    Then the manual walkthrough records 3 of 3 outcomes passing: success, incorrect credentials and missing fields
    And passing automated logic tests cover success, both mismatch directions and all three missing-field combinations
    And the hosted access, privacy and feedback timing checks are recorded as passing

  @FEAT-001 @FAC-010
  Scenario: Release evidence confirms dependency scans and the SBOM before sharing
    Given the security reviewer has selected the dependency scanner and SBOM tooling and format
    And the frontend and backend dependency inventories are confirmed for the release candidate
    When the security reviewer checks the candidate's scan and SBOM evidence
    Then completed dependency scans cover both dependency sets with no unresolved High or Critical findings
    And the software bill of materials represents both dependency sets

  @FEAT-001 @FAC-011
  Scenario: See the welcome banner before signing in
    Given I have just opened the login page
    When I view the page without submitting the form
    Then the banner with the exact text "WELCOME TO CDW" is visible at the top of the login page above the form

  @FEAT-001 @FAC-012
  Scenario: See the welcome banner after a successful demo sign-in
    Given I have entered the displayed demo email and password
    When I select Sign in
    Then I see "Sign-in successful. This was a demo." without leaving the page
    And the banner with the exact text "WELCOME TO CDW" remains visible above the form

  @FEAT-001 @FAC-013
  Scenario Outline: See the welcome banner after an incorrect demo sign-in
    Given I have entered the <email> and the <password>
    When I select Sign in
    Then I see "Incorrect email or password. Check the demo credentials and try again."
    And the banner with the exact text "WELCOME TO CDW" remains visible above the form

    Examples:
      | email                | password                |
      | different demo email | displayed demo password |
      | displayed demo email | different demo password |

  @FEAT-001 @FAC-014
  Scenario: See the welcome banner when only Email is blank
    Given Email is blank and I have entered the displayed demo password
    When I select Sign in
    Then I see "Enter your email." only below Email
    And the banner with the exact text "WELCOME TO CDW" remains visible above the form

  @FEAT-001 @FAC-014
  Scenario: See the welcome banner when only Password is blank
    Given I have entered the displayed demo email and Password is blank
    When I select Sign in
    Then I see "Enter your password." only below Password
    And the banner with the exact text "WELCOME TO CDW" remains visible above the form

  @FEAT-001 @FAC-014
  Scenario: See the welcome banner when both fields are blank
    Given Email and Password are both blank
    When I select Sign in
    Then I see "Enter your email." below Email and "Enter your password." below Password
    And the banner with the exact text "WELCOME TO CDW" remains visible above the form
