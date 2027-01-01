/* Gecici dosyalarini surekli yazip okuyan oyun taklidi (CC0): 24 dosya x 2 MB, her okumayi bellekteki kopyayla karsilastirir */
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define N 24
#define S 2097152
static unsigned char*g[N];static unsigned r=7;static unsigned rn(void){r=r*1103515245+12345;return r>>7;}
static LRESULT CALLBACK P(HWND w,UINT m,WPARAM a,LPARAM l){return DefWindowProcA(w,m,a,l);}
static void yaz(const char*t){FILE*f=fopen("sonuc.txt","wb");fputs(t,f);fclose(f);}
int WINAPI WinMain(HINSTANCE h,HINSTANCE q,LPSTR c,int sh){WNDCLASSA k={0};MSG m;char n[40],z[200];int i,j;FILE*f;DWORD t,l=0;unsigned char b[4096];unsigned ok=0,bad=0,w=0;
 k.lpfnWndProc=P;k.hInstance=h;k.lpszClassName="D";RegisterClassA(&k);CreateWindowExA(0,"D","D",WS_POPUP|WS_VISIBLE,0,0,640,480,0,0,h,0);
 for(i=0;i<N;i++){g[i]=malloc(S);for(j=0;j<S;j++)g[i][j]=(unsigned char)rn();sprintf(n,"T%d.TMP",i);f=fopen(n,"wb");fwrite(g[i],1,S,f);fclose(f);}
 t=GetTickCount();while(GetTickCount()-t<90000){while(PeekMessageA(&m,0,0,0,PM_REMOVE))DispatchMessageA(&m);
  for(j=0;j<40;j++){unsigned p;i=rn()%N;p=(rn()%(S/4096))*4096;sprintf(n,"T%d.TMP",i);f=fopen(n,"rb");if(!f){bad++;continue;}fseek(f,p,0);if(fread(b,1,4096,f)==4096&&!memcmp(b,g[i]+p,4096))ok++;else bad++;fclose(f);}
  if(GetTickCount()-l>1500){unsigned p=(rn()%(S/4096))*4096;l=GetTickCount();i=rn()%N;for(j=0;j<4096;j++)g[i][p+j]=(unsigned char)rn();sprintf(n,"T%d.TMP",i);f=fopen(n,"r+b");fseek(f,p,0);fwrite(g[i]+p,1,4096,f);fclose(f);w++;}
  Sleep(1);}
 sprintf(z,"ok=%u bozuk=%u yazma=%u BITTI",ok,bad,w);yaz(z);while(1){while(PeekMessageA(&m,0,0,0,PM_REMOVE))DispatchMessageA(&m);Sleep(20);}}
