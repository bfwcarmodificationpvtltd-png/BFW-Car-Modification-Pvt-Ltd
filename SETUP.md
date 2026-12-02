# BFW Car Modification — Website and Owner Console

## Website addresses

Upload this folder to an HTTPS host. `index.html` is the customer website and `admin.html` is the separate owner console. Keep both files and the scripts, stylesheet, and images in the same directory. The customer navigation has no owner login link.

Both pages are configured for the supplied Realtime Database in Firebase project `bfw-car-modification-793a1`. Local file previews show the bundled website content. Use HTTPS for the live database and Google sign-in. If Chrome shows **File** in the address bar, open the hosted page instead. The email/password interface is included in this package and requires uploading this version.

## Enable your owner account

The BFW Web App configuration is already included in `firebase-config.js`.

1. In **Firebase Console → Authentication → Sign-in method**, enable **Email/Password**. Under **Authentication → Users**, create the user `bfwcarmodificationpvtltd@gmail.com` if no Firebase Auth user has this address. Choose a new password for the Firebase account in the console. If the address already exists, do not delete or duplicate it. Use **Reset admin password** to request a reset for that existing user. Google sign-in remains available if the Google provider is enabled.
2. Under **Authentication → Settings → Authorized domains**, add the HTTPS hostname where the files are hosted. In **Realtime Database → Rules**, back up the existing rules, merge any unrelated app rules, then publish the included `database.rules.json`. Both password and Google logins require BFW's exact verified email address on the server.
3. Upload the website files to the HTTPS host. Open `/admin.html`, type the Firebase admin password, and select **Sign in with email**. If prompted, select **Send verification email**, open that link from the BFW inbox, then select **I verified my email** or sign in again. Once signed in, use **Publish changes** to update the live storefront.

Enter the Firebase password only in the hosted admin form or the Firebase console. The distributed files use the public Web App config and contain no login password.

## Edit and publish

- **Page Editor** provides searchable original-page fields for text, image URLs, links, placeholders, and accessibility labels. Choose a field, select the language where available, edit its value and select **Keep edit**. Choose spacing, catalog columns, and animation settings if you need them. Then select **Publish changes**. **Use original** removes a field override after publishing. Until the first change is published, the storefront retains the supplied layout and content.
- **Website Content** keeps the existing brand, hero, marketing copy, translations, hours and contact editors. Use **Services**, **Vehicle Builds**, **Body Parts**, **Team**, and **Social** for their lists and media. **Bookings** and **Tracking** handle requests and customer tracking links, QR codes and COD amounts. The Pronto shortcut opens the separate courier portal.
- For catalog edits, use the form's save action and check Firebase Cloud status. Open the customer site in a separate tab to confirm the published content. Open customer pages subscribe to Firebase changes; you do not have to replace the HTML each time an owner publishes.

Public Page Editor changes are content and layout settings. New functionality and arbitrary template code changes use the website source.

## Hosting files

Required: `index.html`, `admin.html`, `website.js`, `firebase-config.js`, `presentation-fields.js`, `presentation.js`, `owner.css`, `qr-code.js`, and `images/`. Keep the provided QR implementation license with the code. Apply `database.rules.json` in Firebase, outside the website's public folder.
