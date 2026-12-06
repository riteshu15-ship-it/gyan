import { User } from '../models/User.js';
import { CompetitionRegistration } from '../models/CompetitionRegistration.js';
import { AppError } from '../utils/AppError.js';
import { cloudinary } from '../config/cloudinary.js';
import { escapeRegex } from '../utils/regex.js';
import { cleanPhone, phoneVariants } from '../utils/phone.js';
import { sniffImageType } from '../utils/imageSniff.js';

/**
 * Mask an email address: r***@gmail.com
 */
export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) return '***@***.com';
  if (localPart.length <= 2) {
    return `${localPart[0]}***@${domain}`;
  }
  return `${localPart[0]}***${localPart[localPart.length - 1]}@${domain}`;
}

/**
 * Mask a phone number: 98****3210
 */
export function maskPhone(phone?: string): string | undefined {
  if (!phone || phone.length < 6) return undefined;
  const start = phone.slice(0, 2);
  const end = phone.slice(-4);
  return `${start}${'*'.repeat(Math.max(2, phone.length - 6))}${end}`;
}

export async function getUserProfile(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }
  return user.toPublicJSON();
}

export async function updateUserProfile(
  userId: string,
  updateData: {
    name?: string;
    institution?: string;
    city?: string;
    state?: string;
    country?: string;
    educationLevel?: string;
    hideFromLeaderboards?: boolean;
  }
) {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }

  if (updateData.name) user.name = updateData.name;
  if (updateData.institution !== undefined) user.institution = updateData.institution;
  if (updateData.city !== undefined) user.city = updateData.city;
  if (updateData.state !== undefined) user.state = updateData.state;
  if (updateData.country !== undefined) user.country = updateData.country;
  if (updateData.educationLevel !== undefined) user.educationLevel = updateData.educationLevel;
  if (updateData.hideFromLeaderboards !== undefined) user.hideFromLeaderboards = updateData.hideFromLeaderboards;

  await user.save();
  return user.toPublicJSON();
}

export async function uploadAvatar(userId: string, fileBuffer: Buffer, mimetype: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }

  // The MIME type comes from the client, so check the file's real signature instead
  const realType = sniffImageType(fileBuffer);
  if (!realType) {
    throw AppError.badRequest('That file is not a valid JPEG, PNG or WebP image.');
  }

  // Upload to Cloudinary as a data URI
  const b64 = Buffer.from(fileBuffer).toString('base64');
  const dataURI = `data:${realType};base64,${b64}`;
  void mimetype;

  const uploadResult = await cloudinary.uploader.upload(dataURI, {
    folder: 'gyan26/avatars',
    public_id: `user_${userId}`,
    overwrite: true,
    invalidate: true, // do not keep serving the previous photo from the CDN cache
    resource_type: 'image',
    transformation: [
      { width: 400, height: 400, crop: 'fill', gravity: 'face' },
      { quality: 'auto', fetch_format: 'auto' },
    ],
  });

  user.photo = uploadResult.secure_url;
  await user.save();

  return { photo: user.photo };
}

export interface PlayerSearchParams {
  query: string;
  competitionId?: string;
  category?: string;
  page?: number;
  limit?: number;
  currentUserId: string;
}

export async function searchPlayers(params: PlayerSearchParams) {
  const { query, competitionId, category, page = 1, limit = 10, currentUserId } = params;

  if (!query || query.trim().length < 2) {
    return { players: [], meta: { page: 1, limit, total: 0, totalPages: 0 } };
  }

  // Bound the paging values: they come straight from the query string
  const safeLimit = Math.min(50, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 10));
  const safePage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);

  const cleanQuery = query.trim().slice(0, 60);
  // Names match by (escaped) text. An email or phone number only matches when typed in full, so the
  // search cannot be used to list everyone whose address merely contains a letter.
  const nameRegex = new RegExp(escapeRegex(cleanQuery), 'i');
  const looksLikeEmail = cleanQuery.includes('@');
  const phoneCandidates = phoneVariants(cleanPhone(cleanQuery));

  // If searching for a competition, exclude players already registered in that competition
  let excludedUserIds: string[] = [currentUserId];
  if (competitionId) {
    const existingRegistrations = await CompetitionRegistration.find({
      competitionId,
      status: 'confirmed',
    }).select('memberUserIds');

    for (const reg of existingRegistrations) {
      for (const mId of reg.memberUserIds) {
        excludedUserIds.push(mId.toString());
      }
    }
  }

  // Under-18 protection:
  // Hide minors without guardian consent
  // 18 years ago date:
  const eighteenYearsAgo = new Date();
  eighteenYearsAgo.setFullYear(eighteenYearsAgo.getFullYear() - 18);

  const filter: Record<string, unknown> = {
    _id: { $nin: excludedUserIds },
    isActive: true,
    deletedAt: { $exists: false },
    $or: [
      { name: nameRegex },
      ...(looksLikeEmail ? [{ email: cleanQuery.toLowerCase() }] : []),
      { phone: { $in: phoneCandidates } },
    ],
    // Minor filter: either adult (DOB <= 18 yrs ago) OR minor with guardian consent
    $and: [
      {
        $or: [
          { dateOfBirth: { $lte: eighteenYearsAgo } },
          { guardianConsentAt: { $exists: true, $ne: null } },
        ],
      },
    ],
  };

  if (category) {
    filter.educationLevel = category;
  }

  const skip = (safePage - 1) * safeLimit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email phone photo educationLevel city state country dateOfBirth')
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const sanitizedPlayers = users.map((u) => {
    const isMinor = u.dateOfBirth ? new Date(u.dateOfBirth) > eighteenYearsAgo : false;

    return {
      _id: u._id.toString(),
      name: u.name,
      photo: u.photo,
      educationLevel: u.educationLevel,
      city: u.city,
      state: u.state,
      // For minors: never expose email/phone even masked in public search results
      email: isMinor ? undefined : maskEmail(u.email),
      phone: isMinor ? undefined : maskPhone(u.phone),
      isMinor,
    };
  });

  return {
    players: sanitizedPlayers,
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}
