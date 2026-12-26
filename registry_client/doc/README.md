There are 2 web UI's: admin and client.

1. admin

There is admin access token saved in local storage.
Check it on page load. If it expired, remove it.
Page without admin access token means not logged in.

/admin page
If not logged in, then show to forms: register and login.
register form has fields: first name, last name, phone, org. name.
login form has field: phone.
After success submit of any form we save returned admin id and open check_sms_code form.
it has field SMS Code. on submit, we sent saved admin id and entered code. 
On success, server returns admin access token. We save it to local storage.
We use it for all requests to server as bearer token.

When admin is logged in (have non expired token),
we load all the days of the admin.

There are panels: month calendar, time table of hourly sessions.

Month calendar is on the left side panel.
we can switch to next/prev month.
when we jump to another month, we need to update to another selected day.
we can see current year and month. calendar is monday-first. 
empty days have white/transparent back. color. active loaded days are blue color.
past days are grey color. current day is green color.
selected day has special border.
current day is selected, by default.
when we load or select by mouse another selected day,
we load the sessions from the server for that day,
and update time table to show sessions of that day.
if the day is empty yet, we show form with button to create a day instead of time table.
when we click on that button new day is created and empty time table visualized.
when we switch to another month or select another day, the url is changed to specific date
like /admin/2026-12-26.

Time table is a table with 24 rows from 00 hour to 23 hour. Each row is for the hourly session.
There are columns: start time, limit of places, free places available.
If there is a session, then all columns are filled.
If there is no session, then there is a button to add a session for that time.
When we click, there is a form appear with the field for the limit with 1 as default value and button to create a session.
On success session created, the common session row appear in the row.

2. client

There is client access token saved in local storage.
Check it on page load. If it expired, remove it.
Page without client access token means not logged in.

/client/parts page

if not logged in, there is register and login forms.
if logged in, there is a list of parts.
each part shows the date and start hour, first name and last name of the admin, button to cancel the part of the client.

/client/admins/:admin_id/sessions

if not logged in, there is register and login forms.
if logged in, show the month calendar on the left side and the time table of the selected day in the center, and the full list of client parts on the right side.
if the session is available and there is free place, then there is available the button to take place.
by click on that button the row become green. and the button in the row become Cancel.
by that Cancel button, the client can cancel his participation in that session.

