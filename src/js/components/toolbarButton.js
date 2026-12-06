import "../../css/ToolbarButton.css";
import React, { Component } from "react";
import { commandLabel } from "../i18n";

export default class ToolbarButton extends Component{
  constructor(props){
    super(props)
    this.state = {};
  }

  handleOnClick(){
    this.props.onClick(this.props.command)
  }

  render(){
    return <button className="toolbarbutton" onClick={this.handleOnClick.bind(this)}>
      <span className="toolbaricon" style={{ WebkitMaskImage: `url(${this.props.icon})`, maskImage: `url(${this.props.icon})` }} />
      { this.props.command ?
        <div className={`tooltip tooltip${this.props.style}`}>
          {/* Подпись по-русски, сокращение — как набирают: английское из
              ядра. Имя команды внутри не меняется, см. i18n/dictionary.js. */}
          <p>{`${commandLabel(this.props.command)} (${this.props.shortcut})`}</p>
        </div>
        : <></>
      }
    </button>;
  };

}