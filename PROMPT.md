
We are using firebase and vanilla javascript.
We are deploying our website to github pages. 
We are using the firebase SDK using their CDN. 

We are using the Firebase Realtime Database.
We are using Email/Password with Firebase Authentication.

We are going to manually upload images to the github repo, and manually copy the image URLs into our CMS.

The database structure is:

publishers
 - id
 - name
 - logo
 - url

shows
- id
- name
- release_year
- image
- url
- IMDb_rating
- IMDb_url
- publisher_id

Use the following file structure:

root
- css
- javascript
- index.html
- login.html
- admin.html

The home page is index.html, this will just be a public list of popular anime.

The login.html page will use firebase authentication to login using email and password.

The admin.html page will have a dashboard for logged in users to manage publishers and anime. Each need a list, add, edit, and delete. 

When adding images to publishers or animes just provide a text box for me to enter a URL. We are not using a browse button or firebase storage.

Ignore my seed folder.