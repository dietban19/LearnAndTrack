import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/client';
import { firebaseAdminAuth } from '@/lib/firebase/admin';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace('Bearer ', '').trim();

    if (!token) {
      return NextResponse.json({ error: 'Missing token' }, { status: 401 });
    }

    // Verify Firebase token
    const decoded = await firebaseAdminAuth.verifyIdToken(token);
    console.log('THIST IS DECODED: ', decoded);
    const firebaseUid = decoded.uid;
    const email = decoded.email || '';

    // Look up app user by firebase_uid
    const { data: existingUser, error: userError } = await supabaseServer
      .from('app_users')
      .select('*')
      .eq('firebase_uid', firebaseUid)
      .maybeSingle();

    if (userError) {
      console.error(userError);
      return NextResponse.json({ error: 'DB error' }, { status: 500 });
    }

    let appUser = existingUser;

    // For now, assume Slice 0 is TEACHER signup
    if (!appUser) {
      const { data, error } = await supabaseServer
        .from('app_users')
        .insert({
          firebase_uid: firebaseUid,
          email,
          role: 'TEACHER',
        })
        .select('*')
        .single();

      if (error) {
        console.error(error);
        return NextResponse.json(
          { error: 'Failed to create app user' },
          { status: 500 },
        );
      }

      appUser = data;
    }

    // Ensure teacher_profile exists
    const { data: existingProfile, error: profileError } = await supabaseServer
      .from('teacher_profiles')
      .select('*')
      .eq('user_id', appUser.id)
      .maybeSingle();

    if (profileError) {
      console.error(profileError);
      return NextResponse.json({ error: 'DB error' }, { status: 500 });
    }

    let teacherProfile = existingProfile;

    if (!teacherProfile) {
      const displayName = email || 'Teacher';

      const { data, error } = await supabaseServer
        .from('teacher_profiles')
        .insert({
          user_id: appUser.id,
          display_name: displayName,
        })
        .select('*')
        .single();

      if (error) {
        console.error(error);
        return NextResponse.json(
          { error: 'Failed to create teacher profile' },
          { status: 500 },
        );
      }

      teacherProfile = data;
    }

    return NextResponse.json({
      userId: appUser.id,
      role: appUser.role,
      profile: teacherProfile,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
