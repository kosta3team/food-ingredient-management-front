const login = function () {
    let id = document.querySelector("#email");
    let password = document.querySelector("#password");
    let loginError = document.querySelector("#loginError");

    axios.post("http://localhost:8881/login",
        {username:id.value, password:password.value}, {withCredentials: true})
        .then(response => {
            sessionStorage.__au__ = response.headers.authorization;
			location.href = "/index.html";
        }).catch(error => {
        loginError.style.display = "block";
        console.log(error);
    }).finally(() => {
        id.value = "";
        password.value = "";
    })
}


document.querySelector("#login").addEventListener("click", login);