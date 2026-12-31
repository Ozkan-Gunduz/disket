/* bosta duran oyun: 1) mesaj bekler 2) CM gibi surekli PeekMessage ile doner 3) Peek + Sleep(1) */
#define INITGUID
#include <windows.h>
#include <ddraw.h>
#include <stdio.h>
#include <string.h>
static LRESULT CALLBACK P(HWND w,UINT m,WPARAM a,LPARAM l){return DefWindowProcA(w,m,a,l);}
int WINAPI WinMain(HINSTANCE h,HINSTANCE q,LPSTR c,int s){WNDCLASSA k={0};MSG m;HWND w;LPDIRECTDRAW d1=0;LPDIRECTDRAW4 d=0;LPDIRECTDRAWSURFACE4 p=0;DDSURFACEDESC2 e;DDBLTFX fx;DWORD t;int ph;FILE*f;char z[40];
 DeleteFileA("faz.txt");k.lpfnWndProc=P;k.hInstance=h;k.lpszClassName="D";RegisterClassA(&k);w=CreateWindowExA(0,"D","D",WS_POPUP|WS_VISIBLE,0,0,800,600,0,0,h,0);
 DirectDrawCreate(0,&d1,0);IDirectDraw_QueryInterface(d1,&IID_IDirectDraw4,(void**)&d);IDirectDraw4_SetCooperativeLevel(d,w,DDSCL_EXCLUSIVE|DDSCL_FULLSCREEN);IDirectDraw4_SetDisplayMode(d,800,600,16,0,0);
 memset(&e,0,sizeof e);e.dwSize=sizeof e;e.dwFlags=DDSD_CAPS;e.ddsCaps.dwCaps=DDSCAPS_PRIMARYSURFACE;IDirectDraw4_CreateSurface(d,&e,&p,0);memset(&fx,0,sizeof fx);fx.dwSize=sizeof fx;fx.dwFillColor=0x3456;IDirectDrawSurface4_Blt(p,0,0,0,DDBLT_COLORFILL|DDBLT_WAIT,&fx);
 for(ph=0;ph<3;ph++){f=fopen("faz.txt","wb");sprintf(z,"faz%d",ph);fputs(z,f);fclose(f);if(ph==0)SetTimer(w,1,500,0);t=GetTickCount();
  while(GetTickCount()-t<38000){if(ph==0){GetMessageA(&m,0,0,0);DispatchMessageA(&m);}else{while(PeekMessageA(&m,0,0,0,PM_REMOVE))DispatchMessageA(&m);if(ph==2)Sleep(1);}}}
 return 0;}
