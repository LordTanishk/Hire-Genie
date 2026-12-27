import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { Strategy as LinkedInStrategy } from 'passport-linkedin-oauth2';
import { User } from '../models/User';

export function configurePassport(): void {
  // ── GitHub Strategy ───────────────────────────────────────────────────────
  passport.use(
    new GitHubStrategy(
      {
        clientID:     process.env.GITHUB_CLIENT_ID || '',
        clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
        callbackURL:  process.env.GITHUB_CALLBACK_URL || 'http://localhost:5000/api/auth/github/callback',
        scope:        ['read:user', 'user:email', 'read:org'],
      },
      async (accessToken: string, _refreshToken: string, profile: any, done: Function) => {
        try {
          const email =
            (profile.emails && profile.emails[0]?.value) ||
            `${profile.username}@github.noreply`;

          let user = await User.findOne({ githubId: profile.id });
          if (!user) {
            // Try to merge with existing email account
            user = await User.findOne({ email });
          }

          if (user) {
            user.githubId    = profile.id;
            user.githubToken = accessToken;
            user.githubUrl   = `https://github.com/${profile.username}`;
            if (!user.name) user.name = profile.displayName || profile.username;
            await user.save();
          } else {
            user = await User.create({
              email,
              name:        profile.displayName || profile.username,
              username:    profile.username + '_gh',
              githubId:    profile.id,
              githubToken: accessToken,
              githubUrl:   `https://github.com/${profile.username}`,
            });
          }

          return done(null, user as any);
        } catch (err) {
          return done(err);
        }
      }
    )
  );

  // ── LinkedIn Strategy ─────────────────────────────────────────────────────
  passport.use(
    new LinkedInStrategy(
      {
        clientID:     process.env.LINKEDIN_CLIENT_ID || '',
        clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
        callbackURL:  process.env.LINKEDIN_CALLBACK_URL || 'http://localhost:5000/api/auth/linkedin/callback',
        scope:        ['r_liteprofile', 'r_emailaddress'],
      },
      async (accessToken: string, _refreshToken: string, profile: any, done: Function) => {
        try {
          const email =
            (profile.emails && profile.emails[0]?.value) ||
            `${profile.id}@linkedin.noreply`;

          let user = await User.findOne({ linkedinId: profile.id });
          if (!user) {
            user = await User.findOne({ email });
          }

          if (user) {
            user.linkedinId    = profile.id;
            user.linkedinToken = accessToken;
            if (!user.name) user.name = profile.displayName;
            await user.save();
          } else {
            user = await User.create({
              email,
              name:          profile.displayName,
              username:      `li_${profile.id}`,
              linkedinId:    profile.id,
              linkedinToken: accessToken,
            });
          }

          return done(null, user as any);
        } catch (err) {
          return done(err);
        }
      }
    )
  );

  // Minimal session serialisation (not used — JWT-only)
  passport.serializeUser((user: any, done) => done(null, user._id));
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await User.findById(id);
      done(null, user as any);
    } catch (err) {
      done(err);
    }
  });
}
