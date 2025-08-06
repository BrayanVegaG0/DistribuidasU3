const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const GitHubStrategy = require("passport-github2").Strategy;
const mongoose = require("mongoose");
require("dotenv").config();

// Conexión a MongoDB
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

// Modelo de usuario
const UserSchema = new mongoose.Schema({
    provider: String,
    providerId: String,
    displayName: String,
    email: String,
    photo: String,
    accessToken: String
});
const User = mongoose.model("User", UserSchema);

// Estrategia Google
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
    let user = await User.findOne({ provider: "google", providerId: profile.id });
    if (!user) {
        user = await User.create({
            provider: "google",
            providerId: profile.id,
            displayName: profile.displayName,
            email: profile.emails[0].value,
            photo: profile.photos[0].value,
            accessToken
        });
    } else {
        user.accessToken = accessToken;
        await user.save();
    }
    return done(null, user);
}));

// Estrategia GitHub
passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: "/auth/github/callback"
}, async (accessToken, refreshToken, profile, done) => {
    let user = await User.findOne({ provider: "github", providerId: profile.id });
    if (!user) {
        user = await User.create({
            provider: "github",
            providerId: profile.id,
            displayName: profile.displayName,
            email: profile.emails[0].value,
            photo: profile.photos[0].value,
            accessToken
        });
    } else {
        user.accessToken = accessToken;
        await user.save();
    }
    return done(null, user);
}));


passport.serializeUser((user, done) => {
    done(null, user.id); // Guarda solo el id en la sesión
});

passport.deserializeUser(async (id, done) => {
    const user = await User.findById(id);
    done(null, user);
});